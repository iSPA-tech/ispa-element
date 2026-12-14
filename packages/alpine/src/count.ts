import { countUp, observeReveal, readDuration, type CountUpHandle } from '@ispa-tech/element-core'
import type { DirectiveCallback } from 'alpinejs'
import { ODOMETER_HOST, SR_ONLY } from './classes.ts'
import { renderOdometer } from './odometer.ts'

const decimals = (n: number) => {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot < 0 || s.includes('e') ? 0 : s.length - dot - 1
}

function readFormat(el: HTMLElement): Intl.NumberFormatOptions {
  try {
    return el.dataset.format ? (JSON.parse(el.dataset.format) as Intl.NumberFormatOptions) : {}
  } catch {
    console.warn('[ispa-element] x-ispa-count: data-format is not valid JSON.', el)
    return {}
  }
}

/**
 * `x-ispa-count="expression"`: a number formatted for the page language (`<html lang>`), that counts to a new
 * value when the expression changes, and counts up from zero when it first scrolls into view.
 *
 * The final number is in the markup, so it is readable before Alpine starts and without JavaScript; text the
 * server rendered is left as it is until the number has to move. A number already on screen when Alpine starts
 * does not count: it would replace a value the visitor is reading with zero. Under reduced motion nothing counts.
 * While a number moves, it is hidden from assistive technology and a visually hidden copy of the final text is
 * read instead.
 *
 * Options, as attributes on the element: `data-format` (JSON for Intl.NumberFormat), `data-duration` (duration
 * token name, default `base`), `data-placeholder` (shown for null, default an em dash). The modifier `.odometer`
 * rolls the digits in columns instead of counting.
 */
export const count: DirectiveCallback = (el, { expression, modifiers }, { evaluateLater, effect, cleanup }) => {
  const read = evaluateLater<number | null | undefined>(expression)
  const odometer = modifiers.includes('odometer')
  const duration = el.dataset.duration || 'base'
  const placeholder = el.dataset.placeholder ?? '—'
  const formatter = new Intl.NumberFormat(el.ownerDocument.documentElement.lang || 'en-US', readFormat(el))
  const maxDecimals = formatter.resolvedOptions().maximumFractionDigits ?? 0
  const format = (n: number | null) => (n == null ? placeholder : formatter.format(n))

  let valuePart = el.querySelector<HTMLElement>('[data-part="value"]')
  let finalPart = el.querySelector<HTMLElement>('[data-part="final-text"]')
  /** The moving part and the hidden final text. A plain element gets them the first time its number moves. */
  function parts(): { value: HTMLElement; final: HTMLElement } {
    if (!valuePart) {
      valuePart = el.ownerDocument.createElement('span')
      valuePart.dataset.part = 'value'
      valuePart.append(...Array.from(el.childNodes))
      el.append(valuePart)
    }
    if (!finalPart) {
      finalPart = el.ownerDocument.createElement('span')
      finalPart.dataset.part = 'final-text'
      finalPart.className = SR_ONLY
      finalPart.hidden = true
      el.append(finalPart)
    }
    return { value: valuePart, final: finalPart }
  }
  /** Show `text`; `moving` hides it from assistive technology behind the final text. */
  function show(text: string, finalText: string, moving: boolean) {
    if (!moving && !valuePart && !finalPart) {
      el.textContent = text
      return
    }
    const { value, final } = parts()
    if (odometer && target != null) {
      value.classList.add(...ODOMETER_HOST.split(' '))
      renderOdometer(value, finalText, duration)
    } else {
      value.classList.remove(...ODOMETER_HOST.split(' '))
      value.textContent = text
    }
    if (moving) value.setAttribute('aria-hidden', 'true')
    else value.removeAttribute('aria-hidden')
    final.textContent = moving ? finalText : ''
    final.hidden = !moving
  }

  let target: number | null = null
  let shown: number | null = null
  let run: CountUpHandle | null = null
  let animating = false
  let scale = 1
  let first = true
  // False while the element waits below the fold for its entrance count.
  let entered = false

  function settle() {
    run?.cancel()
    run = null
    animating = false
    shown = target
    // Odometer columns are never the plain final text, so the hidden copy stays.
    show(format(target), format(target), odometer && target != null)
  }
  function onFrame(v: number) {
    shown = v === target ? target : Math.round(v * scale) / scale
    animating = v !== target
    if (animating) show(format(shown), format(target), true)
    else settle()
  }
  function animate(from: number, to: number) {
    scale = 10 ** Math.min(maxDecimals, Math.max(decimals(from), decimals(to)))
    if (run && animating) return run.retarget(to)
    animating = true
    shown = from
    show(format(from), format(to), true)
    run = countUp({ from, to, duration: readDuration(el, `transition-duration-${duration}`), onFrame })
  }

  const stopObserving = observeReveal(el, {
    onReveal: () => {
      const waited = !entered && !first
      entered = true
      // Scrolled into view after the start: the entrance count. Odometer columns do not count; they are drawn once.
      if (waited && !odometer && target != null) animate(0, target)
    },
  })

  effect(() => {
    read((next) => {
      const previous = target
      target = typeof next === 'number' && Number.isFinite(next) ? next : null
      if (first) {
        first = false
        shown = target
        // Server text stays; an empty element, a placeholder and odometer columns are drawn now.
        if (odometer ? target != null : !el.textContent?.trim() || target == null) show(format(target), format(target), odometer && target != null)
        return
      }
      if (target === previous) return
      if (odometer || !entered || target == null || previous == null) return settle()
      animate(shown ?? previous, target)
    })
  })

  cleanup(() => {
    stopObserving()
    run?.cancel()
  })
}
