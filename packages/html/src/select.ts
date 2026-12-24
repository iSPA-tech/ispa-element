import { anchorTo, bemClasses, CLOSE_ICON, createListbox, foldText, recipeValue, selectRecipe, type ListboxController } from '@ispa-tech/element-core'
import { announce, draw, escapeText, idOf, IspaElement } from './base.ts'

const CLOSE = `<svg class="ispa-select__clear-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="${CLOSE_ICON}"/></svg>`
const CHECK =
  '<svg class="ispa-select__check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5"/></svg>'
const COPIED = ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'aria-required']

/**
 * `<ispa-select class="ispa-select …">` around the field of a native `<select>`: a list of our own opens under it. With `searchable` the person types
 * to find an option, `clearable` adds a button that empties the field, and a `multiple` select shows its values as tags. The native select
 * stays: the form reads it, and each choice sends its `input` and `change` events. After the page sets the value by a script, call `refresh()`.
 * Texts: `placeholder` (or the text of an option with an empty value), `empty-text`, `clear-label`, `remove-label`.
 */
export class IspaSelect extends IspaElement {
  /** Close the list and draw the field again. */
  #redraw = () => {}

  override refresh(): void {
    this.#redraw()
  }

  protected start(): (() => void) | undefined {
    const native = this.querySelector('select')
    const field = this.querySelector<HTMLElement>('.ispa-select__field')
    if (!native || !field) return
    const many = native.multiple
    const searchable = this.hasAttribute('searchable')
    const size = [...this.classList].map((name) => name.replace('ispa-select--', '')).find((name) => recipeValue(selectRecipe, 'size', name) === name)
    const { parts } = bemClasses(selectRecipe, { size, many, fixed: !searchable })

    const control = draw(
      `<span class="${parts.control}"><span class="${parts.value}" aria-hidden="true"><span class="${parts.text}"></span></span>` +
        `<input type="text" class="${parts.input}" role="combobox" autocomplete="off" aria-haspopup="listbox" aria-expanded="false"${searchable ? ' aria-autocomplete="list"' : ' readonly'}><span hidden></span></span>`,
    )
    const shown = control.firstElementChild as HTMLElement
    const input = control.querySelector('input')!
    const spoken = control.lastElementChild as HTMLElement
    const list = draw(`<div class="${parts.list}" role="listbox" popover="manual"${many ? ' aria-multiselectable="true"' : ''}></div>`)
    const clear = draw<HTMLButtonElement>(`<button type="button" tabindex="-1" class="${parts.clear}" aria-label="${escapeText(this.getAttribute('clear-label') || 'Clear')}">${CLOSE}</button>`)
    const suffix = this.querySelector('.ispa-select__suffix')
    if (many) field.classList.add('ispa-select__field--many')
    field.insertBefore(control, native.nextSibling)
    suffix?.prepend(clear)
    this.append(list)
    input.setAttribute('aria-controls', idOf(list))
    const tabIndex = native.getAttribute('tabindex')
    if (tabIndex) input.tabIndex = Number(tabIndex)
    native.tabIndex = -1
    native.setAttribute('data-drawn', '')
    // One field for a screen reader too: ours. What is drawn beside its input is said by its description.
    native.setAttribute('aria-hidden', 'true')

    // An option without a value is the text of the empty field, not a choice.
    const isBlank = (option: HTMLOptionElement) => option.value === '' && !many
    const placeholder = () => this.getAttribute('placeholder') ?? (many ? '' : (Array.from(native.options).find(isBlank)?.text ?? ''))
    const chosen = () => Array.from(native.options).filter((option) => option.selected && !isBlank(option))
    const isOff = (option: HTMLOptionElement) => option.disabled || (option.parentElement instanceof HTMLOptGroupElement && option.parentElement.disabled)
    let options: HTMLOptionElement[] = []
    const rowId = (index: number) => `${list.id}-${index}`

    const box: ListboxController = createListbox({
      count: () => options.length,
      isDisabled: (index) => isOff(options[index]!),
      label: (index) => options[index]!.text,
      onSelect: (index) => choose(options[index]!),
    })
    box.subscribe((active) => {
      for (const row of list.querySelectorAll('[role="option"]')) row.classList.toggle('ispa-select__option--active', row.id === rowId(active))
      if (active < 0) return input.removeAttribute('aria-activedescendant')
      input.setAttribute('aria-activedescendant', rowId(active))
      document.getElementById(rowId(active))?.scrollIntoView({ block: 'nearest' })
    })

    const isOpen = () => input.getAttribute('aria-expanded') === 'true'
    let unplace: (() => void) | null = null

    function drawField(): void {
      const values = chosen()
      const text = values.length && !many ? values[0]!.text : placeholder()
      for (const tag of field!.querySelectorAll(':scope > .ispa-select__tag')) tag.remove()
      if (many)
        for (const option of values) {
          const remove = escapeText(`${self.getAttribute('remove-label') || 'Remove'} ${option.text}`)
          const tag = draw(
            `<span class="${parts.tag}"><span class="${parts.text}">${escapeText(option.text)}</span>` +
              (native!.disabled ? '' : `<button type="button" tabindex="-1" class="${parts['tag-remove']}" aria-label="${remove}">${CLOSE.replace('clear-icon', 'tag-icon')}</button>`) +
              '</span>',
          )
          tag.querySelector('button')?.addEventListener('click', () => set(option, false))
          field!.insertBefore(tag, control)
        }
      shown.hidden = input.value !== '' || (many && values.length > 0)
      shown.classList.toggle('ispa-select__value--faint', !values.length || (searchable && isOpen()))
      shown.firstElementChild!.textContent = text
      // The input is empty beside the chosen text, so its description says what is chosen.
      spoken.textContent = values.map((option) => option.text).join(', ')
      input.disabled = native!.disabled
      shown.setAttribute('aria-disabled', String(input.disabled))
      self.toggleAttribute('data-clearable', self.hasAttribute('clearable') && values.length > 0 && !native!.disabled)
      for (const name of COPIED) {
        const value = name === 'aria-required' && native!.required ? 'true' : native!.getAttribute(name)
        if (value !== null) input.setAttribute(name, value)
        else input.removeAttribute(name)
      }
      input.setAttribute('aria-describedby', [native!.getAttribute('aria-describedby'), idOf(spoken)].filter(Boolean).join(' '))
      // A label for the native select names our field too.
      if (!native!.hasAttribute('aria-label') && !native!.hasAttribute('aria-labelledby') && native!.labels.length) input.setAttribute('aria-labelledby', Array.from(native!.labels, idOf).join(' '))
      list.setAttribute('aria-label', input.getAttribute('aria-label') ?? native!.labels[0]?.textContent?.trim() ?? (placeholder() || 'Options'))
    }

    function drawList(): void {
      const words = foldText(input.value.trim())
      options = Array.from(native!.options).filter((option) => !isBlank(option) && !option.hidden && (!words || foldText(option.text).includes(words)))
      let group: Element | null = null
      let html = ''
      options.forEach((option, index) => {
        const parent = option.parentElement
        if (parent instanceof HTMLOptGroupElement && parent !== group) html += `<div class="${parts.group}" role="presentation">${escapeText(parent.label)}</div>`
        group = parent
        const look = bemClasses(selectRecipe, { size: false, tone: false, active: index === box.active, chosen: option.selected, off: isOff(option), child: parent instanceof HTMLOptGroupElement }).parts
        html +=
          `<div class="${look.option}" role="option" id="${rowId(index)}" aria-selected="${option.selected}"${isOff(option) ? ' aria-disabled="true"' : ''}>` +
          `<span class="${parts.label}">${escapeText(option.text)}</span>${many && option.selected ? CHECK : ''}</div>`
      })
      list.innerHTML = html || `<div class="${parts.empty}">${escapeText(self.getAttribute('empty-text') || 'No data')}</div>`
    }

    const open = () => {
      if (isOpen() || native.disabled) return
      input.setAttribute('aria-expanded', 'true')
      this.setAttribute('data-open', '')
      box.reset()
      drawList()
      list.style.minWidth = `${field.offsetWidth}px`
      list.showPopover()
      unplace = anchorTo(field, list, { placement: 'bottom-start', offset: 4 })
      const at = options.findIndex((option) => option.selected && !isOff(option))
      box.setActive(at >= 0 ? at : options.findIndex((option) => !isOff(option)))
      drawField()
    }
    const close = () => {
      if (!isOpen()) return
      input.setAttribute('aria-expanded', 'false')
      this.removeAttribute('data-open')
      unplace?.()
      unplace = null
      list.hidePopover()
      delete list.dataset.placement
      box.reset()
      input.value = ''
      drawField()
    }
    const set = (option: HTMLOptionElement, on: boolean) => {
      if (option.selected === on && !many) return
      option.selected = on
      announce(native)
    }
    const choose = (option: HTMLOptionElement) => {
      if (isOff(option)) return
      if (many) input.value = ''
      set(option, many ? !option.selected : true)
      if (!many) return close()
      drawList()
      box.setActive(options.indexOf(option))
    }
    const empty = () => {
      const blank = Array.from(native.options).find(isBlank)
      if (blank) blank.selected = true
      else for (const option of native.options) option.selected = false
      announce(native)
    }

    const events = new AbortController()
    const on = <T extends EventTarget>(target: T, type: string, listener: (event: never) => void) => target.addEventListener(type, listener as EventListener, { signal: events.signal })
    on(field, 'mousedown', (event: MouseEvent) => {
      if (event.button > 0 || native.disabled) return
      if ((event.target as Element).closest('button')) return event.preventDefault()
      if (event.target !== input) event.preventDefault()
      input.focus()
      if (isOpen() && !searchable) close()
      else open()
    })
    on(clear, 'click', () => {
      empty()
      close()
      input.focus()
    })
    on(input, 'input', () => {
      open()
      drawList()
      box.reset()
      box.setActive(options.findIndex((option) => !isOff(option)))
      drawField()
    })
    on(input, 'keydown', (event: KeyboardEvent) => {
      if (event.isComposing) return
      const typing = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
      if (event.key === 'Escape' && isOpen()) {
        // Used up here, so a dialog around the field stays open.
        event.preventDefault()
        event.stopPropagation()
        close()
      } else if (event.key === 'Tab') close()
      else if (event.key === 'Backspace' && input.value === '') {
        const last = chosen().at(-1)
        if (many && last) set(last, false)
        else if (this.hasAttribute('clearable') && last) empty()
      } else if (!isOpen()) {
        if (['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key) || (event.key === ' ' && !searchable)) {
          event.preventDefault()
          open()
        } else if (typing && !searchable) {
          open()
          box.typeahead(event.key)
        }
      } else if (event.key === ' ' && !searchable) {
        event.preventDefault()
        if (box.active >= 0) choose(options[box.active]!)
      } else if (typing && !searchable) box.typeahead(event.key)
      else box.onKeydown(event)
    })
    on(input, 'blur', close)
    // The list never takes the focus from the field.
    on(list, 'mousedown', (event: MouseEvent) => event.preventDefault())
    const rowOf = (event: Event) => Number((event.target as Element).closest('[role="option"]')?.id.split('-').at(-1) ?? -1)
    on(list, 'mousemove', (event: MouseEvent) => rowOf(event) >= 0 && box.setActive(rowOf(event)))
    on(list, 'click', (event: MouseEvent) => rowOf(event) >= 0 && choose(options[rowOf(event)]!))
    // A press on the label, or the browser that shows a field with an error, gives the focus to the native select.
    on(native, 'focus', () => input.focus())
    on(native, 'change', () => {
      drawField()
      if (isOpen()) drawList()
    })
    on(document, 'reset', (event: Event) => event.target === native.form && setTimeout(drawField))
    // Options that arrive later, and `disabled` or an error set by the page.
    const observer = new MutationObserver(() => {
      drawField()
      if (isOpen()) drawList()
    })
    observer.observe(native, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'label', ...COPIED] })
    const self = this
    this.#redraw = drawField
    drawField()

    return () => {
      close()
      observer.disconnect()
      events.abort()
      for (const el of [control, clear, list, ...field.querySelectorAll(':scope > .ispa-select__tag')]) el.remove()
      field.classList.remove('ispa-select__field--many')
      this.removeAttribute('data-clearable')
      native.removeAttribute('data-drawn')
      native.removeAttribute('aria-hidden')
      if (tabIndex === null) native.removeAttribute('tabindex')
      else native.setAttribute('tabindex', tabIndex)
      this.#redraw = () => {}
    }
  }
}
