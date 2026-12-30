import { contrastRatio, onRestored, parseHex, passesAA, isImeKey } from '@ispa-tech/element-core'
import { onFormReset } from './form-reset.ts'

export type ColorInputOptions = {
  /** A background colour: when it is valid the contrast of the value on it is written to `[data-part="contrast"]`. */
  background?: string
  /** The words of the contrast line and the error, in the page language. */
  strings?: { contrast?: string; pass?: string; fail?: string; invalid?: string }
}

/**
 * `x-data="ispaColorInput({ background, strings })"` on the root of an `<x-ispa::color-input>`. The page already holds the
 * parts: the swatch `[data-part="swatch"]`, the hex box `[data-part="field"] input`, the radio `[data-part="preset"]`
 * buttons, `[data-part="error"]` and `[data-part="contrast"]`. This wires them: the hex box is read on blur and Enter
 * (`#ABC` and ` #AbCdEf ` become `#aabbcc` and `#abcdef`; anything else keeps the last valid colour, sets `aria-invalid` and
 * shows the message); the swatch and the presets set the colour; the arrows, Home and End move through the presets and
 * choose; the contrast line is written again each time. Raises `ispa-color-change` (`detail: { value }`) when the colour
 * changes, and a native `change` on the hex box when it was picked from the swatch or a preset.
 */
export function ispaColorInput(options: ColorInputOptions = {}) {
  const background = parseHex(options.background ?? '')
  const words = {
    contrast: options.strings?.contrast ?? 'Contrast {ratio}:1',
    pass: options.strings?.pass ?? 'Passes AA',
    fail: options.strings?.fail ?? 'Fails AA',
    invalid: options.strings?.invalid ?? 'Enter a color like #1a2b3c',
  }
  let root: HTMLElement
  let swatch: HTMLInputElement | null = null
  let box: HTMLInputElement | null = null
  let error: HTMLElement | null = null
  let contrast: HTMLElement | null = null
  let presets: HTMLElement[] = []
  let value = ''
  let stop = () => {}

  /** Write the value into every part. `text` is false while the person is typing in the box. */
  function render(text = true) {
    if (text && box && box.value !== value) box.value = value
    if (swatch) swatch.value = value || '#000000'
    const stop = Math.max(0, presets.findIndex((p) => p.dataset.hex === value))
    presets.forEach((preset, index) => {
      preset.setAttribute('aria-checked', preset.dataset.hex === value ? 'true' : 'false')
      preset.tabIndex = index === stop ? 0 : -1
    })
    if (!contrast) return
    const text$ = contrast.querySelector('[data-part="contrast-text"]')
    if (background === null || value === '') {
      contrast.removeAttribute('data-pass')
      if (text$) text$.textContent = ''
      return
    }
    const ratio = contrastRatio(value, background)
    const pass = passesAA(ratio)
    contrast.dataset.pass = String(pass)
    if (text$) text$.textContent = `${words.contrast.replace('{ratio}', String(ratio))} · ${pass ? words.pass : words.fail}`
  }
  function setInvalid(on: boolean) {
    if (box) {
      if (on) box.setAttribute('aria-invalid', 'true')
      else box.removeAttribute('aria-invalid')
    }
    if (error) {
      error.textContent = on ? words.invalid : ''
      error.hidden = !on
    }
  }
  function set(hex: string, fromBox = false) {
    const moved = hex !== value
    value = hex
    setInvalid(false)
    render(true)
    if (moved) root.dispatchEvent(new CustomEvent('ispa-color-change', { detail: { value }, bubbles: true }))
    // A pick has no native change of its own on the box: the page that listens to the box still hears one.
    if (moved && !fromBox) box?.dispatchEvent(new Event('change', { bubbles: true }))
  }

  return {
    init(this: { $el: HTMLElement }) {
      root = this.$el
      swatch = root.querySelector<HTMLInputElement>('[data-part="swatch"]')
      box = root.querySelector<HTMLInputElement>('[data-part="field"] input')
      error = root.querySelector<HTMLElement>('[data-part="error"]')
      contrast = root.querySelector<HTMLElement>('[data-part="contrast"]')
      presets = [...root.querySelectorAll<HTMLElement>('[data-part="preset"]')]
      value = parseHex(box?.value ?? '') ?? ''
      const stopReset = onFormReset(root, () => {
        value = parseHex(box?.value ?? '') ?? ''
        setInvalid(false)
        render(false)
      })
      // A browser that opens the page again puts the swatch back and not the box, which is what the form sends.
      const read = () => {
        if (!swatch || swatch.value === (value || '#000000')) return
        value = parseHex(box?.value ?? '') ?? ''
        render(false)
      }
      read()
      const stopRestored = onRestored(root, read)
      stop = () => {
        stopReset()
        stopRestored()
      }
    },
    destroy: () => stop(),
    onHexInput() {
      setInvalid(false)
    },
    /** Blur or Enter in the hex box. */
    onHexCommit() {
      const text = (box?.value ?? '').trim()
      if (text === '') return set('', true)
      const hex = parseHex(text)
      if (hex === null) return setInvalid(true)
      set(hex, true)
    },
    onHexKey(event: KeyboardEvent) {
      if (event.key === 'Enter' && !isImeKey(event)) this.onHexCommit()
    },
    onSwatchInput() {
      const hex = parseHex(swatch?.value ?? '')
      if (hex !== null) set(hex, true)
    },
    /** The system picker closed: the page that listens to the box hears one `change`, not one for each step of a drag. */
    onSwatchChange() {
      this.onSwatchInput()
      box?.dispatchEvent(new Event('change', { bubbles: true }))
    },
    pick(hex: string) {
      const next = parseHex(hex)
      if (next !== null) set(next)
    },
    onPresetKey(event: KeyboardEvent, index: number) {
      const last = presets.length - 1
      const to =
        event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
        : event.key === 'Home' ? 0
        : event.key === 'End' ? last
        : -1
      if (to < 0) return
      event.preventDefault()
      this.pick(presets[to]!.dataset.hex ?? '')
      presets[to]!.focus()
    },
  }
}
