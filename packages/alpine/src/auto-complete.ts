import { anchorTo, createListbox, type ListboxController, isImeKey, createComposition, plainText } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type AutoCompleteOptions = {
  /** The text in the field. */
  value?: string
  disabled?: boolean
  /** `false` shows every suggestion whatever is typed. Default true. */
  filter?: boolean
}

type Entry = { el: HTMLElement; value: string; disabled: boolean }

const tokens = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/** The one place the list is put beside the field; the floating helper can be swapped here. */
const place = (trigger: Element, panel: HTMLElement) => anchorTo(trigger, panel, { placement: 'bottom-start', offset: 4 })

/**
 * `x-data="ispaAutoComplete({ value, disabled, filter })"` on the root of the `auto-complete`: an `input[role="combobox"]`
 * (the `data-part="input"`), an optional `data-part="clear"` button and a closed `[role="listbox"]` of
 * `[role="option"]`s with `data-value`. Mirrors `i-auto-complete`: typing filters the suggestions (those that contain
 * the text) and opens the list while any is left, the arrows move through it, Enter puts the active suggestion's
 * value in the field, Escape and Tab close it, and Enter with no active suggestion is left to the form. Any text is
 * allowed; the field posts it under its own `name`. Bind the text with `x-modelable="text"` on the same element;
 * a `change` event carries the text in `detail`, a `search` event the typed text.
 */
export function ispaAutoComplete(options: AutoCompleteOptions = {}) {
  const disabled = options.disabled === true
  let root: HTMLElement
  let input: HTMLInputElement | null = null
  let panel: HTMLElement | null = null
  let clearButton: HTMLElement | null = null
  let entries: Entry[] = []
  let visible: Entry[] = []
  let wanted = false
  let isOpen = false
  let active = -1
  let listbox: ListboxController
  let stopAnchor: (() => void) | null = null
  let stopListbox: (() => void) | null = null
  let stopListening: (() => void) | null = null

  const onOutside = (event: Event) => {
    if (!root.contains(event.target as Node)) {
      wanted = false
      refresh()
    }
  }

  function paintActive(index: number) {
    active = index
    const on = tokens(panel?.dataset.classActive)
    visible.forEach((entry, i) => {
      for (const name of on) entry.el.classList.toggle(name, i === index && !entry.disabled)
      entry.el.setAttribute('aria-selected', i === index ? 'true' : 'false')
    })
    const el = visible[index]?.el
    if (el && isOpen) {
      input?.setAttribute('aria-activedescendant', el.id)
      el.scrollIntoView?.({ block: 'nearest' })
    } else input?.removeAttribute('aria-activedescendant')
  }

  /** Filter the suggestions by the text in the field, and open or close the list to match. */
  function refresh() {
    const text = input?.value ?? ''
    visible = entries.filter((entry) => options.filter === false || text === '' || plainText(entry.value).includes(plainText(text)))
    const set = new Set(visible)
    for (const entry of entries) entry.el.hidden = !set.has(entry)
    listbox.setActive(-1)
    const now = wanted && visible.length > 0 && !disabled
    if (now === isOpen || !panel) return
    isOpen = now
    panel.hidden = !now
    input?.setAttribute('aria-expanded', now ? 'true' : 'false')
    if (now) {
      document.addEventListener('pointerdown', onOutside, true)
      panel.style.minWidth = `${root.getBoundingClientRect().width}px`
      stopAnchor = place(root, panel)
    } else {
      document.removeEventListener('pointerdown', onOutside, true)
      stopAnchor?.()
      stopAnchor = null
      delete panel.dataset.placement
      listbox.reset()
      paintActive(-1)
    }
  }

  return {
    text: options.value ?? '',

    init(this: Magics & { text: string; repaint(): void }) {
      root = this.$el
      const self = this
      input = root.querySelector<HTMLInputElement>('[data-part="input"]')
      panel = root.querySelector<HTMLElement>('[role="listbox"]')
      clearButton = root.querySelector<HTMLElement>('[data-part="clear"]')
      entries = Array.from(panel?.querySelectorAll<HTMLElement>('[role="option"]') ?? []).map((el) => ({
        el,
        value: el.dataset.value ?? '',
        disabled: el.getAttribute('aria-disabled') === 'true',
      }))
      visible = [...entries]

      listbox = createListbox({
        count: () => visible.length,
        isDisabled: (index) => visible[index]?.disabled === true,
        onSelect: (index) => choose(visible[index]!),
      })
      stopListbox = listbox.subscribe(paintActive)

      // While an input method composes, `change` has the text as it is, but a search is asked for only at a pause: it is not finished. This is the text
      // before.
      const composition = createComposition()
      let untold: string | null = null
      const forget = () => {
        untold = null
        composition.forget()
      }
      const setText = (value: string) => {
        forget()
        self.text = value
        if (input && input.value !== value) input.value = value
        if (clearButton) clearButton.hidden = value === ''
        self.$dispatch('change', value)
      }
      function choose(entry: Entry) {
        if (entry.disabled || disabled) return
        setText(entry.value)
        // Focus first: taking the focus asks for the list, and the choice has just answered it.
        input?.focus()
        wanted = false
        refresh()
      }

      const onInput = (event: Event) => {
        const value = input?.value ?? ''
        const holds = composition.holds(event)
        // Firefox sends the text once more after a composition.
        const same = value === self.text
        // What the page was asked for last, or had when the composition began.
        const before = untold ?? self.text
        if (!same || !holds) forget()
        if (holds) untold = before
        self.text = value
        if (clearButton) clearButton.hidden = value === ''
        if (!same) self.$dispatch('change', value)
        const tell = () => {
          forget()
          self.$dispatch('search', value)
        }
        if (value !== before && !holds) tell()
        else if (value !== before && !same) composition.paused(tell)
        wanted = true
        refresh()
      }
      const onCompositionEnd = (event: Event) => {
        composition.end()
        if (untold !== null) onInput(event)
      }
      const onKeydown = (event: KeyboardEvent) => {
        if (isImeKey(event)) return
        if (event.key === 'Escape' && isOpen) {
          event.preventDefault()
          event.stopPropagation()
          wanted = false
          return refresh()
        }
        if (event.key === 'Tab') {
          wanted = false
          return refresh()
        }
        if (!isOpen) {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            wanted = true
            refresh()
          }
          return
        }
        // Enter with no suggestion active belongs to the form around the field.
        if (event.key === 'Enter' && active < 0) return
        // Home, End and the page keys move the caret here: only the arrows and Enter drive the list.
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter') listbox.onKeydown(event)
      }
      const onFocus = () => {
        wanted = true
        refresh()
      }
      const onBlur = (event: Event) => {
        // Left without an end: the text counts as it is.
        if (composition.end() && untold !== null) onInput(event)
        wanted = false
        refresh()
      }
      const onClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement
        if (target.closest('[data-part="clear"]')) {
          setText('')
          input?.focus()
          return
        }
        const row = target.closest<HTMLElement>('[role="option"]')
        const entry = entries.find((item) => item.el === row)
        if (entry) choose(entry)
      }
      const onMove = (event: MouseEvent) => {
        const index = visible.findIndex((entry) => entry.el === (event.target as HTMLElement).closest('[role="option"]'))
        if (index >= 0) listbox.setActive(index)
      }
      const keepFocus = (event: Event) => event.preventDefault()

      input?.addEventListener('input', onInput)
      input?.addEventListener('compositionstart', composition.start)
      input?.addEventListener('compositionend', onCompositionEnd)
      input?.addEventListener('keydown', onKeydown)
      input?.addEventListener('focus', onFocus)
      input?.addEventListener('blur', onBlur)
      root.addEventListener('click', onClick)
      clearButton?.addEventListener('mousedown', keepFocus)
      panel?.addEventListener('mousedown', keepFocus)
      panel?.addEventListener('mousemove', onMove)
      stopListening = () => {
        composition.forget()
        input?.removeEventListener('input', onInput)
        input?.removeEventListener('compositionstart', composition.start)
        input?.removeEventListener('compositionend', onCompositionEnd)
        input?.removeEventListener('keydown', onKeydown)
        input?.removeEventListener('focus', onFocus)
        input?.removeEventListener('blur', onBlur)
        root.removeEventListener('click', onClick)
        clearButton?.removeEventListener('mousedown', keepFocus)
        panel?.removeEventListener('mousedown', keepFocus)
        panel?.removeEventListener('mousemove', onMove)
      }

      // A text set from outside (`x-model`) shows in the field.
      this.$watch('text', () => {
        // The value of the page wins over a text that is not finished.
        if (input && input.value !== String(self.text ?? '')) forget()
        self.repaint()
      })
    },

    repaint(this: { text: string }) {
      const next = String(this.text ?? '')
      if (input && input.value !== next) input.value = next
      if (clearButton) clearButton.hidden = next === ''
    },

    /** Take the text over that is in the field. */
    read(this: { text: string; repaint(): void }) {
      if (input) this.text = input.value
      this.repaint()
    },

    destroy() {
      document.removeEventListener('pointerdown', onOutside, true)
      stopAnchor?.()
      stopListbox?.()
      stopListening?.()
      stopAnchor = stopListbox = stopListening = null
    },
  }
}
