import { awaitsOtherEnd, formatDate, secondOfDay as seconds } from '@ispa-tech/element-core'
import { createShell, pageLocale, readFormatted, timeColumns, type Shell, type TimeColumns } from './picker-shell.ts'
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
 * `error` (`data-label-order`), each with its classes in `data-cls-on` and `data-cls-off`. A `change` event carries the value (a string, or
 * the pair); bind it with `x-modelable="model"`. Typing: Enter and leaving the field read the text, and text that does not
 * fit goes back.
 */
export function ispaTimePicker(options: TimePickerOptions = {}) {
  const range = options.range === true
  const format = options.format || 'HH:mm:ss'
  const valueFormat = options.valueFormat || 'HH:mm:ss'
  const allowClear = options.allowClear !== false
  const disabled = [0, 1].map((i) => (Array.isArray(options.disabled) ? options.disabled[i] === true : options.disabled === true))
  const count = range ? 2 : 1
  const steps = { hourStep: options.hourStep ?? 1, minuteStep: options.minuteStep ?? 1, secondStep: options.secondStep ?? 1 }

  let self: Self
  let root: HTMLElement
  let shell: Shell
  let columns: TimeColumns | null = null
  let locale = 'en-US'
  let committed: Pair = [null, null]
  let pending: Pair = [null, null]
  // One end typed while the other is still missing: it stays in its field, with no value yet, until the other end is known.
  let typed: Pair | null = null
  let active = 0
  let stopListening: Array<() => void> = []
  let swapped = false
  const reversed = ([from, to]: Pair) => range && !!from && !!to && seconds(from) > seconds(to)
  /** An end before the start that the page does not want: it stays as entered and is not a value. */
  const refused = (pair: Pair) => options.allowOvernight !== true && options.autoSwap === false && reversed(pair)
  // What the server said about the end, before the script.
  let ownInvalid: string | null = null

  const show = (d: Date | null) => (d ? formatDate(d, format, locale) : '')
  const readValue = (v: unknown): Date | null => readFormatted(v, valueFormat, locale) ?? readFormatted(v, format, locale)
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
  const shown = (): Pair => (isOpen() ? pending : (typed ?? committed))

  function paint() {
    const pair = shown()
    shell.inputs.forEach((input, i) => {
      input.value = show(pair[i] ?? null)
    })
    // While the fields show a refused pair, the form must not send the earlier one in its place.
    shell.writeValues(written(committed), refused(pair))
    paintOrder(pair)
    shell.setClearable(allowClear && committed.slice(0, count).some(Boolean))
    if (isOpen()) {
      // OK confirms the field being chosen: with no time in it (or, for an end, no start before it) there is nothing to confirm.
      const ok = shell.panel.querySelector<HTMLButtonElement>('[data-part="ok"]')
      if (ok) ok.disabled = !pending[active] || (range && active === 1 && (!pending[0] || refused(pending)))
      columns?.update(pending[active] ?? null)
      shell.inputs.forEach((input, i) => {
        for (const c of (shell.panel.dataset.clsActiveInput ?? '').split(/\s+/).filter(Boolean)) input.classList.toggle(c, range && i === active)
      })
    }
  }

  /** The line after the end (`hint`), and the reason under the field when the end is before the start (`error`). */
  function paintOrder(pair: Pair) {
    if (!range) return
    const line = (name: string, text: string) => {
      const el = root.querySelector<HTMLElement>(`[data-part="${name}"]`)
      if (!el) return
      if (el.textContent !== text) el.textContent = text
      el.className = (text ? el.dataset.clsOn : el.dataset.clsOff) ?? ''
    }
    const label = (part: string, name: string) => root.querySelector<HTMLElement>(`[data-part="${part}"]`)?.dataset[name] ?? ''
    line('hint', options.allowOvernight === true ? (reversed(pair) ? label('hint', 'labelNextDay') : '') : options.autoSwap === true && swapped ? label('hint', 'labelSwapped') : '')
    const wrong = refused(pair)
    line('error', wrong ? label('error', 'labelOrder') : '')
    root.toggleAttribute('data-reversed', wrong)
    const end = shell.inputs[1]
    if (wrong) end?.setAttribute('aria-invalid', 'true')
    else if (ownInvalid === null) end?.removeAttribute('aria-invalid')
    else end?.setAttribute('aria-invalid', ownInvalid)
  }

  function commit(pair: Pair | null) {
    if (pair && refused(pair)) {
      typed = pending = pair
      paint()
      return
    }
    swapped = !!pair && options.allowOvernight !== true && reversed(pair)
    if (!pair) committed = [null, null]
    else committed = swapped ? [pair[1], pair[0]] : pair
    pending = [...committed]
    typed = null
    const model = modelOf(committed)
    self.model = model
    paint()
    root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: model }))
  }

  function readText(i: number) {
    const raw = shell.inputs[i]!.value.trim()
    const others = shell.inputs.some((input, j) => j !== i && input.value.trim() !== '')
    if (raw === '') {
      // Emptying every field clears the value (the keyboard way to clear); emptying one goes back.
      if (allowClear && !others) {
        commit(null)
        return
      }
    } else {
      const date = readFormatted(raw, format, locale, committed[i])
      if (date) {
        const next: Pair = [...shown()]
        next[i] = date
        if (count === 1 || (next[0] && next[1] && (options.allowOvernight === true || !awaitsOtherEnd(next, committed, i === 0 ? 0 : 1, seconds)))) {
          commit(next)
        } else {
          swapped = false
          typed = pending = next
        }
      }
    }
    paint()
  }
  const changedText = (i: number) => shell.inputs[i]!.value.trim() !== show(shown()[i] ?? null)
  const readChanged = () => shell.inputs.forEach((_, i) => changedText(i) && readText(i))
  /** The focus leaves the control: a pair that waited for its other end is the value now. */
  const commitTyped = () => {
    if (typed?.[0] && typed[1]) commit(typed)
  }
  const isField = (target: EventTarget | null) => shell.inputs.includes(target as HTMLInputElement)

  function confirm() {
    if (!pending[active]) return
    if (range && active === 0) {
      // By keyboard the focus goes to the columns of the end (OK is off until a time is chosen in them).
      const focused = shell.panel.contains(document.activeElement)
      active = 1
      paint()
      if (focused) columns?.focus()
      return
    }
    if (range && (!pending[0] || refused(pending))) return
    commit(pending)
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
        onLeave(refocus) {
          readChanged()
          // A press outside while the focus is in the panel: no field will blur.
          if (!refocus && !isField(document.activeElement)) commitTyped()
        },
        onEscape: () => (typed = null),
        onToggle(open) {
          if (open) {
            swapped = false
            pending = [...(typed ?? committed)]
            columns?.update(pending[active] ?? null)
          }
          paint()
          root.dispatchEvent(new CustomEvent('open-change', { bubbles: true, detail: open }))
        },
        onClear() {
          commit(null)
          shell.close(true)
        },
      })
      if (!created) return
      shell = created
      ownInvalid = refused(committed) ? null : (shell.inputs[1]?.getAttribute('aria-invalid') ?? null)
      const host = shell.panel.querySelector<HTMLElement>('[data-part="time"]')
      if (host) columns = timeColumns(host, shell.panel, { format, use12Hours: options.use12Hours === true, ...steps }, (date) => {
        pending = pending.slice() as Pair
        pending[active] = date
        paint()
      })

      shell.inputs.forEach((input, i) => {
        if (disabled[i]) input.disabled = true
        listen(input, 'click', () => {
          if (disabled[i]) return
          active = i
          if (isOpen()) paint()
          else shell.open(i)
        })
        listen(input, 'keydown', (event: KeyboardEvent) => {
          if (disabled[i] || event.isComposing) return
          if (event.key === 'ArrowDown' && !event.altKey) {
            event.preventDefault()
            active = i
            shell.open(i)
            paint()
            columns?.focus()
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (changedText(i)) readText(i)
            else if (isOpen()) shell.close(false)
            else {
              active = i
              shell.open(i)
            }
          }
        })
        listen(input, 'blur', (event: FocusEvent) => {
          if (shell.panel.contains(event.relatedTarget as Node | null)) return
          if (changedText(i)) readText(i)
          if (!isField(event.relatedTarget)) commitTyped()
        })
      })
      const now = shell.panel.querySelector<HTMLElement>('[data-part="now"]')
      if (now) listen(now, 'click', () => {
        pending = pending.slice() as Pair
        pending[active] = new Date()
        paint()
      })
      const ok = shell.panel.querySelector<HTMLElement>('[data-part="ok"]')
      if (ok) listen(ok, 'click', confirm)

      paint()
      // A value set from outside (`x-model`) shows the same way as one chosen here.
      this.$watch('model', (value) => {
        if (!sameModel(value, modelOf(committed))) this.repaint()
      })
    },
    /** Show the value, and drop what was typed. */
    repaint(this: { model: unknown }) {
      committed = toPair(this.model)
      pending = [...committed]
      typed = null
      paint()
    },
    destroy() {
      for (const stop of stopListening) stop()
      stopListening = []
      columns?.destroy()
      shell?.destroy()
    },
  }
}
