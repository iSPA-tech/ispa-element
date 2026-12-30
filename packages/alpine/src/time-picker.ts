import { awaitsOtherEnd, formatDate, leavesWindow, readPickerText, secondOfDay as seconds, timeDay, isImeKey } from '@ispa-tech/element-core'
import { createShell, heldDraft, pageLocale, readFormatted, timeColumns, type HeldDraft, type Shell, type TimeColumns } from './picker-shell.ts'
import type { Magics } from './types.ts'

export type TimePickerOptions = {
  /** Two fields (start and end) instead of one. */
  range?: boolean
  /** What the field shows (dayjs tokens): `HH:mm:ss`, `hh:mm A`, ... */
  format?: string
  /** What is posted: the format of `value`. */
  valueFormat?: string
  value?: string | null | Array<string | null>
  allowClear?: boolean
  disabled?: boolean | boolean[]
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  /** Of a range: keep an end before the start as entered and say "Next day". Wins over `autoSwap`. */
  allowOvernight?: boolean
  /** An end before the start: `true` swaps the two and says so; `false` keeps them in the fields, marked, gives no value and takes both out of the form. Left out, the two swap without a word. */
  autoSwap?: boolean
}

type Pair = [Date | null, Date | null]
type Self = Magics & { model: string | null | Array<string | null> }

/**
 * `x-data="ispaTimePicker({ range, format, valueFormat, value, ... })"` on the root of the time picker and the time range
 * picker (`range: true`). Mirrors `i-time-picker` and `i-time-range-picker`. The markup is in its final state (a text
 * input per field, holding the value in `format` and posting under `name` without JavaScript). Alpine moves the name to
 * a hidden input that posts the value in `valueFormat` (`name[0]` and `name[1]` for a range), opens the panel under the
 * field and builds the hour, minute and second columns in it.
 *
 * Parts, by `data-part`: `input` (or `start` and `end`), `clear`, `icon`, `panel` (with `data-label-hour|minute|second|period`
 * and the `data-cls-*` classes), `time` (the columns go here), `now`, `ok`; of a range also `hint` (`data-label-next-day`, `data-label-swapped`) and
 * `error` (see `heldDraft`), each with its classes in `data-cls-on` and `data-cls-off`. A `change` event carries the value (a string, or
 * the pair); bind it with `x-modelable="model"`. Typing: Enter and leaving the field read the text, and text that does not
 * fit stays with the reason, and the form is not sent.
 */
export function ispaTimePicker(options: TimePickerOptions = {}) {
  const range = options.range === true
  const format = options.format || 'HH:mm:ss'
  const valueFormat = options.valueFormat || 'HH:mm:ss'
  const allowClear = options.allowClear !== false
  const disabled = [0, 1].map((i) => (Array.isArray(options.disabled) ? options.disabled[i] === true : options.disabled === true))
  const count = range ? 2 : 1
  const steps = { hourStep: options.hourStep ?? 1, minuteStep: options.minuteStep ?? 1, secondStep: options.secondStep ?? 1 }

  const day = () => timeDay(valueFormat)

  let self: Self
  let root: HTMLElement
  let shell: Shell
  let columns: TimeColumns | null = null
  let locale = 'en-US'
  let committed: Pair = [null, null]
  // What is typed or chosen and not the value yet.
  let held: HeldDraft
  let active = 0
  let stopListening: Array<() => void> = []
  let swapped = false
  const reversed = ([from, to]: Pair) => range && !!from && !!to && seconds(from) > seconds(to)
  /** An end before the start that the page does not want: it stays as entered and is not a value. */
  const refused = (pair: Pair) => options.allowOvernight !== true && options.autoSwap === false && reversed(pair)
  let orderText = ''

  const show = (d: Date | null) => (d ? formatDate(d, format, locale) : '')
  const readValue = (v: unknown): Date | null => readFormatted(v, valueFormat, locale, day()) ?? readFormatted(v, format, locale, day())
  const toPair = (model: unknown): Pair => {
    const list = Array.isArray(model) ? model : [model]
    return [readValue(list[0]), count === 2 ? readValue(list[1]) : null]
  }
  const written = (pair: Pair): string[] => pair.slice(0, count).map((d) => (d ? formatDate(d, valueFormat, locale) : ''))
  const modelOf = (pair: Pair): string | null | string[] => {
    if (!pair.slice(0, count).some(Boolean)) return null
    return range ? written(pair) : written(pair)[0]!
  }
  const sameModel = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
  const isOpen = () => shell.isOpen()

  function paint() {
    const pair = held.shown()
    // A pair of the page in the wrong order is marked too; it is still its value, and is sent. One that is being chosen is not.
    const order = refused(pair) ? orderText : ''
    held.paint(order)
    // While the fields show what was refused, the form must not send the earlier value in its place.
    shell.writeValues(written(committed), !!held.message() || (!!order && held.chosen()))
    paintHint(pair)
    root.toggleAttribute('data-reversed', !!order)
    shell.setClearable(allowClear && committed.slice(0, count).some(Boolean))
    if (isOpen()) {
      const pending = held.pending()
      // OK confirms the field being chosen: with no time in it (or, for an end, no start before it) there is nothing to confirm.
      const ok = shell.panel.querySelector<HTMLButtonElement>('[data-part="ok"]')
      if (ok) ok.disabled = !pending[active] || (range && active === 1 && (!pending[0] || refused(pending)))
      columns?.update(pending[active] ?? null)
      shell.inputs.forEach((input, i) => {
        for (const c of (shell.panel.dataset.clsActiveInput ?? '').split(/\s+/).filter(Boolean)) input.classList.toggle(c, range && i === active)
      })
    }
  }

  /** The line after the end. */
  function paintHint(pair: Pair) {
    const el = root.querySelector<HTMLElement>('[data-part="hint"]')
    if (!range || !el) return
    const { labelNextDay = '', labelSwapped = '', clsOn = '', clsOff = '' } = el.dataset
    const text = options.allowOvernight === true ? (reversed(pair) ? labelNextDay : '') : options.autoSwap === true && swapped && !held.typed() ? labelSwapped : ''
    if (el.textContent !== text) el.textContent = text
    el.className = text ? clsOn : clsOff
  }

  /** The pair is the value now. */
  function commit(pair: Pair, entered: Pair) {
    swapped = pair[0] !== entered[0]
    committed = pair
    const model = modelOf(committed)
    self.model = model
    paint()
    root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: model }))
  }
  const isField = (target: EventTarget | null) => shell.inputs.includes(target as HTMLInputElement)

  function confirm() {
    held.readTyping()
    if (!held.pending()[active]) return
    if (range && active === 0 && !disabled[1]) {
      // By keyboard the focus goes to the columns of the end (OK is off until a time is chosen in them).
      const focused = shell.panel.contains(document.activeElement)
      active = 1
      paint()
      if (focused) columns?.focus()
      return
    }
    if (!held.confirm()) return
    root.dispatchEvent(new CustomEvent('ok', { bubbles: true, detail: modelOf(committed) }))
    shell.close(true)
  }

  function listen(target: EventTarget, type: string, handler: (event: any) => void) {
    target.addEventListener(type, handler)
    stopListening.push(() => target.removeEventListener(type, handler))
  }

  return {
    model: (options.value ?? null) as string | null | Array<string | null>,
    init(this: Self & { repaint(): void }) {
      self = this
      root = this.$el
      locale = pageLocale()
      committed = toPair(this.model)
      const created = createShell(root, {
        disabled,
        onLeave(how) {
          if (how !== 'tab') return held.submit()
          // The focus may only be going to the other field: the blur decides.
          held.readTyping()
          held.keep()
        },
        onEscape: () => held.cancel(),
        onToggle(open) {
          if (open) {
            swapped = false
            held.open()
          }
          paint()
          root.dispatchEvent(new CustomEvent('open-change', { bubbles: true, detail: open }))
        },
        onClear() {
          held.commit([null, null])
          shell.close(true)
        },
      })
      if (!created) return
      shell = created
      // The server marks a pair in the wrong order; the script does it from here on.
      if (refused(committed)) shell.inputs[1]?.removeAttribute('aria-invalid')
      held = heldDraft(this, root, shell, (text) => {
        orderText = text('order', 'The end is before the start')
        return {
          count,
          isOpen,
          value: () => committed,
          show,
          read: (raw, end) => readPickerText(raw, { format, kind: 'timepicker', current: committed[end] ?? day(), locale, text }),
          incomplete: () => text('ispa.timepicker.incomplete', 'Enter both times'),
          // An end that the page fixed is not swapped either.
          backwards: (pair) => (refused(pair) || (options.allowOvernight !== true && reversed(pair) && disabled.some(Boolean)) ? orderText : ''),
          order: ([from, to]) => (options.allowOvernight !== true && reversed([from, to]) ? [to, from] : [from, to]),
          allowClear: () => allowClear,
          closed: (end) => disabled[end]!,
          awaits: (pair, end) => options.allowOvernight !== true && awaitsOtherEnd(pair, committed, end, seconds),
          commit,
          changed: () => held && paint(),
        }
      })
      const take = (date: Date) => {
        held.readTyping()
        held.take(active as 0 | 1, (pair) => (active ? [pair[0], date] : [date, pair[1]]))
      }
      const host = shell.panel.querySelector<HTMLElement>('[data-part="time"]')
      if (host) columns = timeColumns(host, shell.panel, { format, use12Hours: options.use12Hours === true, ...steps }, take, day)

      shell.inputs.forEach((input, i) => {
        const end = i as 0 | 1
        if (disabled[i]) input.disabled = true
        listen(input, 'click', () => {
          if (disabled[i]) return
          active = i
          if (isOpen()) paint()
          else shell.open(i)
        })
        listen(input, 'keydown', (event: KeyboardEvent) => {
          if (disabled[i] || isImeKey(event)) return
          held.readTyping()
          if (event.key === 'ArrowDown' && !event.altKey) {
            event.preventDefault()
            active = i
            shell.open(i)
            paint()
            columns?.focus()
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (held.unread(end)) held.read(end)
            else if (held.chosen()) {
              held.submit()
              if (!held.message()) shell.close(false)
            } else if (isOpen()) shell.close(false)
            else {
              active = i
              shell.open(i)
            }
          } else if (event.key === 'Escape' && !isOpen() && held.ahead()) {
            // With the panel closed: only the text goes back, and a dialog around the field stays open.
            event.preventDefault()
            event.stopPropagation()
            held.cancel()
          }
        })
        listen(input, 'input', () => held.input(end, input.value))
        listen(input, 'blur', (event: FocusEvent) => {
          if (shell.panel.contains(event.relatedTarget as Node | null)) return
          held.readTyping()
          if (leavesWindow(input)) return
          if (!isField(event.relatedTarget)) held.settle()
          else if (held.unread(end)) held.read(end)
        })
      })
      const now = shell.panel.querySelector<HTMLElement>('[data-part="now"]')
      if (now) listen(now, 'click', () => {
        const at = new Date()
        const now = day()
        now.setHours(at.getHours(), at.getMinutes(), at.getSeconds())
        take(now)
      })
      const ok = shell.panel.querySelector<HTMLElement>('[data-part="ok"]')
      if (ok) listen(ok, 'click', confirm)

      paint()
      // A value set from outside (`x-model`) shows the same way as one chosen here.
      this.$watch('model', (value) => {
        if (sameModel(value, modelOf(committed))) return
        committed = toPair(value)
        paint()
      })
    },
    /** Show the value, and drop what was typed. */
    repaint(this: { model: unknown }) {
      committed = toPair(this.model)
      held?.cancel()
    },
    destroy() {
      for (const stop of stopListening) stop()
      stopListening = []
      columns?.destroy()
      held?.destroy()
      shell?.destroy()
    },
  }
}
