import { afterPress, createPickerDraft, focusRefused, holdSubmit, markRefused, movePanelFocus, parseDate, pressGoesOn, weekStartOf, type PickerDraft, type PickerDraftOptions } from '@ispa-tech/element-core'
import { placeFloating } from './floating.ts'
import { onEscape, openLayer } from './layers.ts'
import type { Magics } from './types.ts'

// What the four pickers (date, range, time, time range) share on the Alpine side: the page language, the classes the
// Blade view writes on the panel, the shell (hidden inputs, ARIA, the floating panel, the clear button) and the hour,
// minute and second columns.

/** The page language, as `Intl` takes it. */
export const pageLocale = (): string => document.documentElement.lang || (typeof navigator === 'undefined' ? '' : navigator.language) || 'en-US'
export { weekStartOf }

/** Read `text` written in `format`, with the month names of `locale`; null when it is no text or does not fit. `base` gives what the format does not show, such as the year. */
export const readFormatted = (text: unknown, format: string, locale: string, base?: Date | null): Date | null => (typeof text === 'string' ? parseDate(text, format, base ?? undefined, locale) : null)

const split = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/** `data-cls-cell-block` on the panel, as a list of class names. The Blade view writes them, so a site's Tailwind sees them. */
export const clsOf = (panel: HTMLElement) => (name: string): string[] => split(panel.dataset['cls' + name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())])

/** Make an element with classes and attributes. */
export function make(tag: string, classes: string[] | string = [], attrs: Record<string, string | undefined> = {}, text?: string): HTMLElement {
  const el = document.createElement(tag)
  const list = typeof classes === 'string' ? split(classes) : classes
  if (list.length) el.classList.add(...list)
  for (const [name, value] of Object.entries(attrs)) if (value !== undefined) el.setAttribute(name, value)
  if (text !== undefined) el.textContent = text
  return el
}

/** Add or remove the classes of a state. */
export function toggleClasses(el: Element, classes: string[], on: boolean): void {
  for (const c of classes) el.classList.toggle(c, on)
}

export type ShellOptions = {
  /** One flag for each text input. A disabled input posts nothing and does not open the panel. */
  disabled: boolean[]
  /** Before the panel closes: Tab leaves the field or the panel (`tab`), or a press outside is `on` something that acts or takes text, or on the empty page (`outside`). */
  onLeave: (how: 'tab' | 'on' | 'outside') => void
  /** Escape, before the panel closes. */
  onEscape?: () => void
  /** After the panel opened or closed. */
  onToggle: (open: boolean) => void
  /** A press on the clear button. */
  onClear: () => void
}

export type Shell = {
  panel: HTMLElement
  inputs: HTMLInputElement[]
  isOpen: () => boolean
  open: (focusIndex?: number) => void
  close: (refocus?: boolean) => void
  /** The posted values, one for each input. `withheld` takes all of them out of the form. */
  writeValues: (values: string[], withheld?: boolean) => void
  setClearable: (has: boolean) => void
  destroy: () => void
}

/**
 * The frame the pickers share. Finds the parts by `data-part` (`input`, or `start` and `end`; `clear`; `icon`; `panel`),
 * moves each input's `name` to a hidden input (the visible text posts under its name only without JavaScript), sets the
 * combobox attributes and runs the floating panel: placed beside the field, closed by Escape (the topmost layer only),
 * by a press outside and by Tab. Tab in the panel goes from stop to stop first (`movePanelFocus`).
 */
export function createShell(root: HTMLElement, options: ShellOptions): Shell | null {
  const found = root.querySelector<HTMLElement>('[data-part="panel"]')
  const inputs = Array.from(root.querySelectorAll<HTMLInputElement>('input[data-part="input"], input[data-part="start"], input[data-part="end"]'))
  if (!found || !inputs.length) return null
  // Closures below do not keep the narrowing of the guard; this constant has the narrowed type.
  const panel: HTMLElement = found
  const field = root.querySelector<HTMLElement>('[data-part="field"]') ?? root
  const clear = root.querySelector<HTMLElement>('[data-part="clear"]')
  const icon = root.querySelector<SVGElement>('[data-part="icon"]')

  const hiddens = inputs.map((input, i) => {
    const name = input.getAttribute('name')
    if (!name || options.disabled[i]) return null
    input.removeAttribute('name')
    const hidden = document.createElement('input')
    hidden.type = 'hidden'
    hidden.name = name
    hidden.value = ''
    hidden.dataset.part = 'value'
    input.after(hidden)
    return hidden
  })
  for (const input of inputs) {
    input.setAttribute('role', 'combobox')
    input.setAttribute('aria-haspopup', 'dialog')
    input.setAttribute('aria-expanded', 'false')
    input.setAttribute('autocomplete', 'off')
    if (panel.id) input.setAttribute('aria-controls', panel.id)
  }

  let isOpen = false
  let focusIndex = 0
  let stopAnchor: (() => void) | null = null
  let releaseLayer: (() => void) | null = null
  let stopEscape: (() => void) | null = null

  const onOutside = (event: Event) => {
    const target = event.target as Node | null
    if (target && (root.contains(target) || panel.contains(target))) return
    leave(pressGoesOn(event, root) ? 'on' : 'outside')
  }
  const onTab = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return
    if (panel.contains(document.activeElement)) {
      if (movePanelFocus(panel, event.shiftKey)) event.preventDefault()
      else leave('tab', true) // the browser's own Tab goes on from the field
    } else if (root.contains(document.activeElement)) leave('tab')
  }
  function leave(how: 'tab' | 'on' | 'outside', refocus = false) {
    options.onLeave(how)
    close(refocus)
  }
  // A press in the panel keeps the focus where it is, so the field does not blur and re-read its text.
  const keepFocus = (event: Event) => event.preventDefault()

  function open(index = 0) {
    focusIndex = index
    if (isOpen || options.disabled.every(Boolean)) return
    isOpen = true
    panel.hidden = false
    root.setAttribute('data-open', '')
    for (const input of inputs) input.setAttribute('aria-expanded', 'true')
    releaseLayer = openLayer(panel)
    stopEscape = onEscape(panel, () => {
      options.onEscape?.()
      close(true)
    })
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('keydown', onTab, true)
    panel.addEventListener('mousedown', keepFocus)
    stopAnchor = placeFloating(field, panel, 'bottom-start', 4)
    options.onToggle(true)
  }
  function close(refocus = false) {
    if (!isOpen) return
    isOpen = false
    stopAnchor?.()
    stopAnchor = null
    releaseLayer?.()
    releaseLayer = null
    stopEscape?.()
    stopEscape = null
    document.removeEventListener('pointerdown', onOutside, true)
    document.removeEventListener('keydown', onTab, true)
    panel.removeEventListener('mousedown', keepFocus)
    panel.hidden = true
    root.removeAttribute('data-open')
    for (const input of inputs) input.setAttribute('aria-expanded', 'false')
    options.onToggle(false)
    if (refocus) inputs[focusIndex]?.focus()
  }

  const press = (event: Event) => {
    event.stopPropagation()
    options.onClear()
  }
  clear?.addEventListener('click', press)
  clear?.addEventListener('mousedown', keepFocus)

  return {
    panel,
    inputs,
    isOpen: () => isOpen,
    open,
    close,
    writeValues(values, withheld = false) {
      hiddens.forEach((hidden, i) => {
        if (!hidden) return
        hidden.value = values[i] ?? ''
        // A form does not send a disabled control.
        hidden.disabled = withheld
      })
    },
    setClearable(has) {
      if (clear) clear.hidden = !has
      icon?.toggleAttribute('data-clearable', has)
    },
    destroy() {
      close(false)
      clear?.removeEventListener('click', press)
      clear?.removeEventListener('mousedown', keepFocus)
      for (const hidden of hiddens) hidden?.remove()
    },
  }
}

export type HeldDraft = PickerDraft & {
  /** Takes in what was typed since the fields were painted, also when no event told of it. */
  readTyping: () => void
  /** Writes the texts, the reasons and the marks. `order` is a reason about a pair that is the value of the page. */
  paint: (order?: string) => void
  leave: (goesOn: boolean) => void
  destroy: () => void
}

/**
 * The draft of a picker (`createPickerDraft`) on the shell: the fields show it, a form asks it, and a reset drops it. The reasons come from
 * `data-part="error"` in the root: `data-label-invalid` (with `{format}`), `-blocked`, `-choose`, `-incomplete` and `-order`, with the classes of
 * the line in `data-cls-on` and `data-cls-off`. The root has `data-noted` while the line says something. `text-error` is sent with the reason, and
 * with an empty string when it is over.
 */
export function heldDraft(self: Magics, root: HTMLElement, shell: Shell, options: (text: (key: string, fallback: string) => string) => PickerDraftOptions, reset: () => void): HeldDraft {
  const { inputs } = shell
  const line = root.querySelector<HTMLElement>('[data-part="error"]')
  const own = inputs.map((input) => [input.getAttribute('aria-invalid'), input.getAttribute('aria-describedby')] as const)
  const text = (key: string, fallback: string) => line?.dataset['label' + key.split('.').pop()!.replace(/^./, (c) => c.toUpperCase())] || fallback
  const draft = createPickerDraft(options(text))
  const drawn = inputs.map(() => '')
  const out = () => inputs.every((input) => input.matches(':disabled'))
  const problems = () => (out() ? ['', ''] : draft.problems())
  const message = () => problems().find(Boolean) ?? ''
  const readTyping = () => inputs.forEach((input, i) => !input.disabled && input.value !== drawn[i] && draft.input(i as 0 | 1, input.value))
  const tell = (reason: string) => root.dispatchEvent(new CustomEvent('text-error', { bubbles: true, detail: reason }))

  // The reason moves what is under the field, so it waits until the press that caused it has ended.
  let said = line?.textContent?.trim() ?? ''
  let later = () => {}
  const say = (reason: string) => {
    if (reason === said) return
    later()
    said = reason
    const put = () => {
      root.toggleAttribute('data-noted', !!reason)
      if (!line) return
      line.textContent = reason
      line.className = (reason ? line.dataset.clsOn : line.dataset.clsOff) ?? ''
    }
    if (reason) later = afterPress(put)
    else put()
  }
  let told = ''
  function paint(order = '') {
    draft.sync()
    const wrong = problems()
    inputs.forEach((input, i) => {
      drawn[i] = draft.text(i as 0 | 1)
      if (input.value !== drawn[i]) input.value = drawn[i]!
      const refused = !!wrong[i] || (i === 1 && !!order)
      const [invalid, described] = own[i]!
      const ids = [described, refused && line?.id && !described?.split(' ').includes(line.id) && line.id].filter(Boolean).join(' ')
      for (const [name, value] of [['aria-invalid', refused ? 'true' : invalid], ['aria-describedby', ids]] as const) {
        if (value) input.setAttribute(name, value)
        else input.removeAttribute(name)
      }
    })
    markRefused(inputs, wrong)
    say(message() || order)
    if (message() === told) return
    told = message()
    tell(told)
  }

  // The text that the server wrote and that is no date, as after a form that came back: it is what the person typed.
  inputs.forEach((input, i) => !input.disabled && input.value.trim() && !draft.shown()[i] && draft.input(i as 0 | 1, input.value))
  const form = inputs[0]!.form
  const free = form && holdSubmit(form, {
    message,
    typing: () => {
      readTyping()
      return !out() && draft.ahead()
    },
    settle: draft.submit,
    focus: () => focusRefused(inputs, problems()),
    report: tell,
    // A page that binds the value with `x-model` has it a moment later.
    get rendered() {
      return '_x_model' in root ? () => new Promise<void>((done) => self.$nextTick(() => done())) : undefined
    },
  })
  // The browser puts the text of the server back into the fields, and leaves the hidden inputs as they are.
  const onReset = () => setTimeout(() => {
    if (!('_x_model' in root)) reset()
    draft.cancel()
  })
  form?.addEventListener('reset', onReset)
  return {
    ...draft, readTyping, paint,
    leave(goesOn) {
      readTyping()
      draft.leave(goesOn)
    },
    destroy() {
      free?.()
      form?.removeEventListener('reset', onReset)
      later()
      markRefused(inputs, [])
      if (told) tell('')
    },
  }
}

export type TimeOptions = { format: string; use12Hours: boolean; hourStep: number; minuteStep: number; secondStep: number }

export type TimeColumns = {
  /** Show `value` as the chosen time (nothing chosen when null). */
  update: (value: Date | null) => void
  /** Move the focus to the chosen option of the first column. */
  focus: () => void
  destroy: () => void
}

const pad = (n: number) => String(n).padStart(2, '0')
const range = (count: number, step: number, first = 0) => Array.from({ length: Math.ceil(count / Math.max(1, step)) }, (_, i) => first + i * Math.max(1, step))

/**
 * Hour, minute, second and AM/PM columns inside `host` (each a listbox; up and down move inside one, left and right go to
 * the next column, Enter and Space choose). The columns come from the format: `HH:mm` has hours and minutes only.
 * It owns no value: `onChange` gets the new `Date`, and `update` shows the value the owner holds.
 */
export function timeColumns(host: HTMLElement, panel: HTMLElement, options: TimeOptions, onChange: (value: Date) => void): TimeColumns {
  const cls = clsOf(panel)
  const tokens = options.format.replace(/\[[^\]]*\]/g, '')
  const twelve = options.use12Hours || /[Aa]/.test(tokens)
  const has = { hour: /[Hh]/.test(tokens), minute: /m/.test(tokens), second: /s/.test(tokens) }
  let value: Date | null = null
  const base = () => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }
  const current = () => value ?? base()
  const label = (name: string, fallback: string) => panel.dataset['label' + name[0]!.toUpperCase() + name.slice(1)] ?? fallback

  const columns: Array<{ name: string; options: Array<number | string>; text: (v: number | string) => string }> = []
  if (has.hour) columns.push({ name: 'hour', options: twelve ? range(12, options.hourStep, 1) : range(24, options.hourStep), text: (v) => pad(Number(v)) })
  if (has.minute) columns.push({ name: 'minute', options: range(60, options.minuteStep), text: (v) => pad(Number(v)) })
  if (has.second) columns.push({ name: 'second', options: range(60, options.secondStep), text: (v) => pad(Number(v)) })
  if (twelve) columns.push({ name: 'period', options: ['AM', 'PM'], text: String })

  const selectedOf = (name: string): number | string | null => {
    if (!value) return null
    const h = value.getHours()
    if (name === 'hour') return twelve ? h % 12 || 12 : h
    if (name === 'minute') return value.getMinutes()
    if (name === 'second') return value.getSeconds()
    return h >= 12 ? 'PM' : 'AM'
  }

  function choose(name: string, chosen: number | string) {
    const c = current()
    const pm = c.getHours() >= 12
    let h = c.getHours()
    let min = c.getMinutes()
    let s = c.getSeconds()
    if (name === 'hour') h = twelve ? (Number(chosen) % 12) + (pm ? 12 : 0) : Number(chosen)
    else if (name === 'minute') min = Number(chosen)
    else if (name === 'second') s = Number(chosen)
    else h = (h % 12) + (chosen === 'PM' ? 12 : 0)
    onChange(new Date(c.getFullYear(), c.getMonth(), c.getDate(), h, min, s))
  }

  host.replaceChildren()
  const nodes = columns.map((column) => {
    const list = make('div', cls('column'), { role: 'listbox', 'aria-label': label(column.name, column.name), 'data-column': column.name })
    const items = column.options.map((v, i) => {
      const option = make('div', cls('option'), { role: 'option', 'data-value': String(v), tabindex: i === 0 ? '0' : '-1', 'aria-selected': 'false' }, column.text(v))
      option.addEventListener('click', () => choose(column.name, v))
      return option
    })
    list.append(...items)
    host.append(list)

    return { column, list, items }
  })

  function onKeydown(event: KeyboardEvent) {
    const option = (event.target as HTMLElement).closest<HTMLElement>('[role="option"]')
    const list = option?.parentElement
    if (!option || !list) return
    const items = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'))
    const i = items.indexOf(option)
    let to: HTMLElement | undefined
    switch (event.key) {
      case 'ArrowDown': to = items[Math.min(i + 1, items.length - 1)]; break
      case 'ArrowUp': to = items[Math.max(i - 1, 0)]; break
      case 'Home': to = items[0]; break
      case 'End': to = items[items.length - 1]; break
      case 'ArrowRight':
      case 'ArrowLeft': {
        const lists = nodes.map((n) => n.list)
        const next = lists[lists.indexOf(list) + (event.key === 'ArrowRight' ? 1 : -1)]
        to = next?.querySelector<HTMLElement>('[role="option"][tabindex="0"]') ?? undefined
        break
      }
      case 'Enter':
      case ' ':
        event.preventDefault()
        option.click()
        return
      default:
        return
    }
    event.preventDefault()
    to?.focus()
  }
  host.addEventListener('keydown', onKeydown)

  function update(next: Date | null) {
    value = next
    for (const { column, items } of nodes) {
      const selected = selectedOf(column.name)
      const fallback = selected === null ? 0 : column.options.indexOf(selected)
      items.forEach((option, i) => {
        const on = selected !== null && column.options[i] === selected
        option.setAttribute('aria-selected', on ? 'true' : 'false')
        option.tabIndex = i === Math.max(0, fallback) ? 0 : -1
        for (const c of cls('option-selected')) option.classList.toggle(c, on)
      })
      // The chosen option comes into view in its column.
      const chosen = items.find((o) => o.getAttribute('aria-selected') === 'true')
      if (chosen) chosen.parentElement!.scrollTop = (chosen.offsetTop - chosen.parentElement!.offsetTop - 4) || 0
    }
  }
  update(null)

  return {
    update,
    focus: () => focusWhenShown(() => nodes[0]?.list.querySelector<HTMLElement>('[role="option"][tabindex="0"]')),
    destroy: () => host.removeEventListener('keydown', onKeydown),
  }
}

/**
 * Focus the element `find` returns. A panel that has just opened is placed by floating-ui a moment later (it is not
 * rendered until then), so a focus call made in the same tick does nothing: try again on the next frames.
 */
export function focusWhenShown(find: () => HTMLElement | null | undefined, frames = 30): void {
  const el = find()
  el?.focus()
  if (document.activeElement === el && el) return
  if (frames > 0) requestAnimationFrame(() => focusWhenShown(find, frames - 1))
}
