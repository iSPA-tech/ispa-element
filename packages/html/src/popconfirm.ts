import { anchorTo, bemClasses, ownPanel, popconfirmRecipe, STATUS_ICONS, type Placement, isImeKey } from '@ispa-tech/element-core'
import { ask, draw, escapeText, idOf, IspaElement, textOf } from './base.ts'

/**
 * `<ispa-popconfirm question="Delete this post?">` around a button or a link: a press asks first, and OK lets the press through, so the
 * button does what it always does: send its form, follow its link, run the script of the page.
 * `<template data-part="title">` and `<template data-part="description">` in the tag take the question and the line under it as markup.
 * Attributes: `description`, `ok-text`, `cancel-text`, `danger`, `placement` (`top` when left out), `disabled` (nothing is asked).
 * Events: `ispa:confirm`, which the page can prevent, or answer later with `event.detail.wait(promise)`: OK is busy until then, and when
 * the promise rejects the panel stays open; and `ispa:cancel`. Without the script nothing is asked: a page that cannot do without the
 * question asks it on the server as well.
 */
export class IspaPopconfirm extends IspaElement {
  protected start(): () => void {
    let close: ((focus: boolean) => void) | null = null
    let passing = false
    const text = (name: string, key: string, fallback: string) => escapeText(this.getAttribute(name) ?? textOf(this, `ispa.popconfirm.${key}`, fallback))

    const open = (trigger: HTMLElement) => {
      const tone = this.hasAttribute('danger') ? 'danger' : 'primary'
      const look = (busy: boolean) => bemClasses(popconfirmRecipe, { ok: busy ? `${tone}-busy` : tone, cancel: busy ? 'waiting' : 'ready' })
      const { root, parts } = look(false)
      // The markup is the page's own, from a template in the page; an attribute is always text.
      const markup = (name: string) => this.querySelector<HTMLTemplateElement>(`:scope > template[data-part="${name}"]`)?.innerHTML
      const own = this.getAttribute('description')
      const description = markup('description') ?? (own && escapeText(own))
      const panel = draw(
        `<div role="dialog" tabindex="-1" popover="manual" class="${root}"><div class="${parts.body}">` +
          `<svg class="${parts.icon}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${STATUS_ICONS.warning}"/></svg>` +
          `<div class="${parts.text}"><div class="${parts.title}">${markup('title') ?? text('question', 'question', 'Are you sure?')}</div>${description ? `<div class="${parts.description}">${description}</div>` : ''}</div></div>` +
          `<div class="${parts.actions}"><button type="button" class="${parts.cancel}">${text('cancel-text', 'cancel', 'Cancel')}</button><button type="button" class="${parts.ok}">${text('ok-text', 'ok', 'OK')}</button></div></div>`,
      )
      const lines = panel.querySelector(`.${parts.title}`)!
      panel.setAttribute('aria-labelledby', idOf(lines))
      if (lines.nextElementSibling) panel.setAttribute('aria-describedby', idOf(lines.nextElementSibling))
      const [cancel, ok] = panel.querySelectorAll('button') as unknown as [HTMLButtonElement, HTMLButtonElement]
      let waiting = false
      // The focus starts on OK, so Enter confirms; a destructive question starts on Cancel, so a second Enter does not delete.
      const first = this.hasAttribute('danger') ? cancel : ok

      const outside = (event: Event) => event.composedPath().includes(this) || close?.(false)
      const shut = (focus: boolean) => {
        if (close !== shut) return
        close = null
        document.removeEventListener('pointerdown', outside, true)
        unplace()
        panel.remove()
        trigger.setAttribute('aria-expanded', 'false')
        if (focus) trigger.focus()
      }
      let spinner: Element | null = null
      const setBusy = (on: boolean) => {
        waiting = on
        const { parts } = look(on)
        ok.className = parts.ok!
        cancel.className = parts.cancel!
        for (const name of ['aria-busy', 'aria-disabled']) {
          if (on) ok.setAttribute(name, 'true')
          else ok.removeAttribute(name)
        }
        cancel.disabled = on
        spinner?.remove()
        spinner = on ? draw(`<span class="${parts.spinner}" aria-hidden="true"></span>`) : null
        if (spinner) ok.prepend(spinner)
      }
      ok.addEventListener('click', async () => {
        if (waiting) return
        const answer = ask(this, 'ispa:confirm')
        if (answer) {
          setBusy(true)
          const went = await answer.then(() => true, () => false)
          // Closed while it waited: the answer is not for a panel that was opened after this one.
          if (close !== shut) return
          if (!went) {
            // The page reports its own error. The panel stays open, so a failure does not look like success: OK can be pressed again.
            setBusy(false)
            return first.focus()
          }
        }
        shut(true)
        if (answer === false) return
        passing = true
        trigger.click()
        passing = false
      })
      cancel.addEventListener('click', () => {
        this.dispatchEvent(new CustomEvent('ispa:cancel', { bubbles: true }))
        shut(true)
      })
      panel.addEventListener('keydown', (event) => {
        if (isImeKey(event)) return
        if (event.key === 'Escape') {
          // Used up here, so a dialog around the trigger stays open.
          event.preventDefault()
          event.stopPropagation()
          shut(true)
        } else if (event.key === 'Tab') {
          event.preventDefault()
          ;(document.activeElement === ok && !cancel.disabled ? cancel : ok).focus()
        }
      })

      close = shut
      this.append(panel)
      panel.showPopover()
      ownPanel(panel, trigger)
      const unplace = anchorTo(trigger, panel, { placement: (this.getAttribute('placement') ?? 'top') as Placement, offset: 8 })
      document.addEventListener('pointerdown', outside, true)
      trigger.setAttribute('aria-haspopup', 'dialog')
      trigger.setAttribute('aria-expanded', 'true')
      first.focus()
    }

    // On its way down, before any listener of the page on the button.
    const onClick = (event: MouseEvent) => {
      const trigger = (event.target as Element).closest<HTMLElement>('button, a, input, [role="button"]')
      if (!trigger || passing || trigger.closest('.ispa-popconfirm') || this.hasAttribute('disabled')) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (close) close(true)
      else open(trigger)
    }
    this.addEventListener('click', onClick, true)
    return () => {
      this.removeEventListener('click', onClick, true)
      close?.(false)
    }
  }
}
