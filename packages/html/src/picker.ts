import { addDays, anchorTo, bemClasses, CLOSE_ICON, datePickerRecipe, formatDate, isUnderDialog, movePanelFocus, parseDate, pickerPanelRecipe, pickerRecipe, secondOfDay, startOfDay, timeRangePickerRecipe, weekStartOf, type Picker } from '@ispa-tech/element-core'
import { announce, coverNative, draw, escapeText, idOf, IspaElement, mirror, MIRRORED, textOf } from './base.ts'
import { createCalendar, type Pair } from './picker/calendar.ts'
import { createTime } from './picker/time.ts'

/** How each kind writes its value: what a native input of that type has. */
const VALUE: Record<string, string> = {
  date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY', time: 'HH:mm', 'datetime-local': 'YYYY-MM-DD[T]HH:mm',
}

const withEnd = (pair: Pair, end: number, date: Date | null): Pair => (end ? [pair[0], date] : [date, pair[1]])

function readWeek(value: string): Date | null {
  const [, year, week] = /^(\d{4})-W(\d{2})$/.exec(value) ?? []
  if (!year) return null
  // The fourth of January is always in the first week.
  const fourth = new Date(Number(year), 0, 4)
  return addDays(fourth, (Number(week) - 1) * 7 - ((fourth.getDay() + 6) % 7))
}

/**
 * `<ispa-picker class="ispa-picker …">` around the field of a native date or time input: a panel of our own opens under it, and the person can
 * type as well. The `type` of the native input says what is chosen: `date`, `week`, `month`, `time` or `datetime-local`; `picker="quarter"`
 * and `picker="year"` go with a text input. Two inputs in the field are the start and the end of a range.
 *
 * The native inputs stay: the form reads them, `min`, `max`, `step` and `required` count, and each choice sends their `input` and `change`
 * events. `step` below 60 adds the seconds. Presets come from the `<datalist>` of the (first) input, for a range as `2026-12-01/2026-12-07`.
 * After the page sets a value by a script, call `refresh()`.
 *
 * Two times take `auto-swap` and `allow-overnight`. Without both, an end before the start swaps the two without a word. `auto-swap` swaps them and
 * says "Swapped"; `auto-swap="false"` refuses the pair: it stays in the fields, the end is marked with the reason, and the native inputs keep what
 * they held but lose their `name` until the pair is in order, so the form sends neither. `allow-overnight` keeps the two as entered and says "Next day"; it wins.
 * Attributes: `format` (what the field shows), `clearable`, `locale` (else the `lang` of the page), `week-start`. Property: `disabledDate`.
 */
export class IspaPicker extends IspaElement {
  static observedAttributes = ['auto-swap', 'allow-overnight']

  /** Dates that cannot be chosen, beside those outside `min` and `max`. */
  disabledDate: ((date: Date) => boolean) | null = null

  #redraw = () => {}

  override refresh(): void {
    this.#redraw()
  }

  protected start(): (() => void) | undefined {
    const field = this.querySelector<HTMLElement>('.ispa-picker__field')
    const natives = Array.from(field?.querySelectorAll<HTMLInputElement>(':scope > input') ?? []).slice(0, 2)
    const first = natives[0]
    // Not `first.type`: a browser that does not know the type says `text`.
    const kind = this.getAttribute('picker') ?? first?.getAttribute('type') ?? 'date'
    if (!field || !first || !VALUE[kind]) return
    const range = natives.length === 2
    const [dated, timed] = [kind !== 'time', kind === 'time' || kind === 'datetime-local']
    const step = Number(first.step) || 60
    const seconds = timed && step < 60 ? ':ss' : ''
    const format = this.getAttribute('format') ?? (VALUE[kind] + seconds).replace('[T]', ' ')
    const locale = this.getAttribute('locale') ?? this.closest<HTMLElement>('[lang]')?.lang ?? 'en-US'
    // A native week starts on Monday, wherever the page is read.
    const weekStart = kind === 'week' ? 1 : Number(this.getAttribute('week-start') ?? weekStartOf(locale))
    const text = (key: string, fallback: string) => textOf(this, key, fallback)
    const write = (date: Date | null) => (date ? formatDate(date, VALUE[kind] + seconds) : '')
    const show = (date: Date | null) => (date ? formatDate(date, format, locale) : '')
    const read = (native: HTMLInputElement) => (kind === 'week' ? readWeek(native.value) : (parseDate(native.value, `${VALUE[kind]}:ss`) ?? parseDate(native.value, VALUE[kind]!)))
    const values = () => [read(first), natives[1] ? read(natives[1]) : null] as Pair
    const blocked = (date: Date) => {
      const own = write(date).slice(0, 10)
      return (!!first.min && own < first.min.slice(0, 10)) || (!!first.max && own > first.max.slice(0, 10)) || this.disabledDate?.(date) === true
    }

    // --- the order of two times. Read each time, so a change of an attribute counts at once.
    const times = range && kind === 'time'
    const flag = (name: string) => (times && this.hasAttribute(name) ? this.getAttribute(name) !== 'false' : null)
    const overnight = () => flag('allow-overnight') === true
    const refuses = () => !overnight() && flag('auto-swap') === false
    const reversed = ([from, to]: Pair) => !!from && !!to && secondOfDay(from) > secondOfDay(to)
    const refused = (pair: Pair) => refuses() && reversed(pair)

    // --- the field
    const look = bemClasses(pickerRecipe).parts
    const names = kind === 'time' ? ['timepicker', 'Select time', 'Start time', 'End time'] : [range ? 'rangepicker' : 'datepicker', 'Select date', 'Start date', 'End date']
    const inputs = natives.map((native, i) => {
      const hint = native.getAttribute('placeholder') ?? (range ? text(`ispa.${names[0]}.${i ? 'end' : 'start'}`, names[2 + i]!) : text(`ispa.${names[0]}.placeholder`, names[1]!))
      const input = draw<HTMLInputElement>(`<input type="text" class="${look.input}" role="combobox" autocomplete="off" aria-haspopup="dialog" aria-expanded="false" placeholder="${escapeText(hint)}">`)
      native.after(input)
      return input
    })
    const uncover = natives.map((native, i) => coverNative(native, inputs[i]!))
    const clear = draw<HTMLButtonElement>(
      `<button type="button" tabindex="-1" class="${look.clear}" aria-label="${escapeText(text('ispa.datepicker.clear', 'Clear'))}"><svg class="${look['clear-icon']}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="${CLOSE_ICON}"/></svg></button>`,
    )
    const suffix = field.querySelector('.ispa-picker__suffix')

    let active = 0
    // What is being chosen while the panel is open. A range shows it in its fields.
    let draft: Pair = [null, null]
    let panel: { el: HTMLElement; paint: () => void; show: (date: Date | null, focus?: boolean) => void; close: () => void } | null = null
    // One end typed past the old value of the other: it waits in its field for the other end. A value set by the page drops it.
    let typed: { over: string; pair: Pair } | null = null
    // What the native inputs held right after a swap: "Swapped" is said for as long as they do.
    let swapped = ''
    const written = () => natives.map((native) => native.value).join('/')
    const waiting = () => (typed?.over === written() ? typed.pair : null)
    const current = () => (panel && range ? draft : (waiting() ?? values()))
    const shown = (i: number) => show(current()[i]!)

    // The line after the end and the reason under the field, drawn only for the option that can say something. Each is there from the
    // start, empty, so that a screen reader hears it change.
    const orderLook = bemClasses(timeRangePickerRecipe).parts
    const lines: { hint?: HTMLElement; error?: HTMLElement } = {}
    const line = (part: 'hint' | 'error', wanted: boolean, message: string) => {
      if (!wanted) {
        lines[part]?.remove()
        delete lines[part]
        return
      }
      const el = (lines[part] ??= draw<HTMLElement>(`<span aria-live="polite" data-part="${part}"></span>`))
      if (!el.isConnected) {
        if (part === 'error') field.after(el)
        else field.insertBefore(el, suffix)
      }
      if (el.textContent !== message) el.textContent = message
      el.className = message ? orderLook[part]! : ''
    }
    // With the reason under it the field keeps its height and the root grows. The tag and the field each have a class for the height.
    let noted = ''
    const resize = (size: string, from: string, to: string) => {
      this.classList.replace(`ispa-picker--${from}-${size}`, `ispa-picker--${to}-${size}`)
      field.classList.replace(`ispa-picker__field--${from}-${size}`, `ispa-picker__field--${to}-${size}`)
    }
    const room = (wanted: boolean) => {
      const size = wanted ? /(?:^|\s)ispa-picker--h-(\w+)/.exec(this.className)?.[1] : undefined
      if (size) resize((noted = size), 'h', 'noted')
      else if (!wanted && noted) {
        resize(noted, 'noted', 'h')
        noted = ''
      }
    }
    // While the fields show a refused pair, the form must not send what the native inputs still hold. They lose their names for that time:
    // `disabled` would be mirrored onto the drawn fields, and an empty value would read as a cleared range.
    const heldNames: Array<string | null> = [null, null]
    const withhold = (on: boolean) => {
      natives.forEach((native, i) => {
        const name = native.getAttribute('name')
        if (on && name !== null) {
          heldNames[i] = name
          native.removeAttribute('name')
        } else if (!on && heldNames[i] !== null) {
          if (name === null) native.setAttribute('name', heldNames[i]!)
          heldNames[i] = null
        }
      })
    }
    const drawOrder = () => {
      const pair = current()
      withhold(refused(pair))
      const says = overnight() || flag('auto-swap') === true
      const nextDay = overnight() && reversed(pair) ? text('ispa.timepicker.next_day', 'Next day') : ''
      const swap = !overnight() && swapped === written() && !waiting() ? text('ispa.timepicker.swapped', 'Swapped') : ''
      line('hint', says, nextDay || swap)
      line('error', refuses(), refused(pair) ? text('ispa.timepicker.end_before_start', 'The end is before the start') : '')
      room(refuses())
      // `mirror` has just written what the native input says about itself; this adds to it.
      for (const [part, el] of Object.entries(lines)) {
        if (!el.textContent) continue
        inputs[1]!.setAttribute('aria-describedby', [inputs[1]!.getAttribute('aria-describedby'), idOf(el)].filter(Boolean).join(' '))
        if (part === 'error') inputs[1]!.setAttribute('aria-invalid', 'true')
      }
    }

    const drawField = () => {
      inputs.forEach((input, i) => {
        input.value = shown(i)
        input.readOnly = natives[i]!.readOnly
        input.setAttribute('aria-expanded', String(!!panel))
        input.classList.toggle(`ispa-${dated ? '' : 'time-'}range-picker__current`, range && !!panel && i === active)
        mirror(natives[i]!, input)
      })
      if (times) drawOrder()
      const canClear = this.hasAttribute('clearable') && natives.some((native) => native.value && !native.disabled && !native.readOnly)
      this.classList.toggle('ispa-picker--clearable', canClear)
      suffix?.querySelector('.ispa-picker__icon')?.classList.toggle('ispa-picker__icon--clearable', canClear)
      if (canClear) suffix?.prepend(clear)
      else clear.remove()
    }

    /** Write the values into the native inputs, the earlier one first. */
    const commit = (pair: Pair) => {
      if (refused(pair)) {
        draft = pair
        typed = { over: written(), pair }
        return drawField()
      }
      const swap = range && !overnight() && !!pair[0] && !!pair[1] && pair[0] > pair[1]
      if (swap) pair = [pair[1], pair[0]]
      draft = pair
      typed = null
      const changed = natives.filter((native, i) => {
        if (write(pair[i]!) === write(read(native)) && (pair[i] || !native.value)) return false
        native.value = write(pair[i]!)
        return true
      })
      swapped = swap && flag('auto-swap') === true ? written() : ''
      drawField()
      changed.forEach(announce)
    }

    const locked = () => natives.every((native) => native.disabled || native.readOnly)

    // --- the panel
    const open = (which = active, focus = false) => {
      if (locked()) return
      active = which
      if (!panel) {
        draft = waiting() ?? values()
        swapped = ''
        panel = build()
        this.setAttribute('data-open', '')
      }
      drawField()
      panel.show(draft[active] ?? (range ? draft[1 - active]! : null), focus)
    }
    const close = (focus = false) => {
      if (!panel) return
      panel.close()
      panel = null
      this.removeAttribute('data-open')
      drawField()
      if (focus) inputs[active]!.focus()
    }
    /** Closing shows the value again, so the text typed so far is read first. */
    const leave = (focus = false) => {
      inputs.forEach((_, i) => readText(i))
      close(focus)
      // A press outside while the focus is in the panel: no field will blur.
      if (!focus && !isField(document.activeElement)) commitTyped()
    }
    const isField = (target: EventTarget | null) => inputs.includes(target as HTMLInputElement)
    /** The focus leaves the control: a pair that waited for its other end is the value now. */
    const commitTyped = () => {
      const pair = waiting()
      if (pair) commit(pair)
    }

    const build = () => {
      const parts = bemClasses(datePickerRecipe).parts
      const el = draw(`<div class="${bemClasses(pickerPanelRecipe, { padded: true }).root}" role="dialog" popover="manual"><div class="${parts.body}"><div class="${parts.main}"><div class="${parts.panels}"></div></div></div></div>`)
      el.setAttribute('aria-label', dated ? text('ispa.datepicker.calendar', 'Calendar') : text('ispa.timepicker.panel', 'Time'))
      for (const input of inputs) input.setAttribute('aria-controls', idOf(el))
      const main = el.querySelector(`.${parts.main}`)!
      const put = (date: Date) => {
        draft = range ? withEnd(draft, active, date) : [date, null]
        paint()
        if (range) drawField()
      }
      const calendar = dated
        ? createCalendar({
            picker: (kind === 'datetime-local' ? 'date' : kind) as Picker, locale, weekStart, text, blocked,
            selected: () => (range ? null : draft[0]),
            range: range ? () => draft : undefined,
            pick: (date) => {
              if (kind === 'week') date = addDays(date, -((date.getDay() + 6) % 7))
              const from = draft[active]
              if (timed) date = new Date(date.getFullYear(), date.getMonth(), date.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)
              // A new start asks for a new end, unless the end was chosen first.
              if (range && active === 0 && draft[0]) draft = [null, null]
              typed = null
              put(date)
              calendar!.show(date)
              if (range && !(draft[0] && draft[1])) return open(1 - active)
              if (timed) return
              commit(draft)
              close(true)
            },
          })
        : null
      const time = timed ? createTime({ format, steps: [Math.max(1, step / 3600), step >= 60 && step < 3600 ? step / 60 : 1, step < 60 ? step : 1], text, change: put }) : null
      main.firstElementChild!.append(...[calendar?.el, time?.el].filter((part) => !!part))

      // A field without a list has no presets. Firefox warns about a lookup of an empty id.
      const list = first.getAttribute('list')
      const presets = list ? [...(document.getElementById(list)?.querySelectorAll('option') ?? [])] : []
      if (presets.length) {
        const side = draw(`<div class="${parts.presets}" role="group"></div>`)
        side.setAttribute('aria-label', text('ispa.datepicker.presets', 'Presets'))
        for (const preset of presets) {
          const button = draw(`<button type="button" class="${parts.preset}">${escapeText(preset.label || preset.value)}</button>`)
          button.addEventListener('click', () => {
            const [from, to] = preset.value.split('/').map((value) => read(Object.assign(document.createElement('input'), { value })))
            commit([from ?? null, to ?? null])
            close(true)
          })
          side.append(button)
        }
        main.before(side)
      }

      // Now or today, and OK where one press does not finish the choice.
      const now = !range && (dated ? kind === 'date' || timed : true)
      const footer = draw(
        `<div class="${parts.footer}">${now ? `<button type="button" class="${parts.today}">${escapeText(timed ? text('ispa.timepicker.now', 'Now') : text('ispa.datepicker.today', 'Today'))}</button>` : '<span></span>'}` +
          `${timed ? `<button type="button" class="${parts.ok}">${escapeText(text('ispa.datepicker.ok', 'OK'))}</button>` : ''}</div>`,
      )
      const ok = footer.querySelector<HTMLButtonElement>(`.${parts.ok}`)
      if (now || timed) main.append(footer)
      if (now)
        footer.firstElementChild!.addEventListener('click', () => {
          const date = new Date()
          if (dated && blocked(date)) return
          put(timed ? date : startOfDay(date))
          if (timed) return panel?.show(date)
          commit(draft)
          close(true)
        })
      ok?.addEventListener('click', () => {
        // The start of two times goes on to the end; by keyboard the focus goes to its columns.
        if (range && !dated && active === 0) return open(1, el.contains(document.activeElement))
        commit(draft)
        close(true)
      })

      const paint = () => {
        calendar?.paint()
        time?.show(draft[active] ?? null)
        if (ok) ok.disabled = range && dated ? !(draft[0] && draft[1]) : !draft[active] || (active === 1 && refused(draft))
      }
      // A press in the panel leaves the focus in the field.
      el.addEventListener('mousedown', (event) => event.preventDefault())
      const outside = (event: Event) => event.composedPath().includes(this) || leave()
      document.addEventListener('pointerdown', outside, true)
      document.addEventListener('keydown', onKey, true)
      this.append(el)
      el.showPopover()
      const unplace = anchorTo(this, el, { placement: 'bottom-start', offset: 4 })
      return {
        el, paint,
        show: (date: Date | null, focus = false) => {
          paint()
          calendar?.show(date ?? startOfDay(new Date()), focus)
          if (!calendar) time!.show(draft[active] ?? null, focus)
        },
        close: () => {
          document.removeEventListener('pointerdown', outside, true)
          document.removeEventListener('keydown', onKey, true)
          unplace()
          el.remove()
        },
      }
    }
    const onKey = (event: KeyboardEvent) => {
      const inside = panel!.el.contains(document.activeElement)
      if (event.key === 'Escape') {
        // A modal dialog over the panel takes the key: it closes first.
        if (isUnderDialog(panel!.el, event)) return
        // Used up here, so a dialog around the field stays open.
        event.preventDefault()
        event.stopPropagation()
        typed = null
        close(true)
      } else if (event.key === 'Tab' && inside) {
        if (movePanelFocus(panel!.el, event.shiftKey)) event.preventDefault()
        // Closed with the focus on the field, so the browser's own Tab goes on from there.
        else leave(true)
      } else if (event.key === 'Tab' && this.contains(document.activeElement)) leave()
    }

    // --- typing: Enter and leaving the field read the text; what does not fit goes back to what the field showed
    const readText = (i: number) => {
      const raw = inputs[i]!.value.trim()
      if (raw === shown(i) || natives[i]!.readOnly) return
      const date = raw ? (format === VALUE.week ? readWeek(raw) : parseDate(raw, format, values()[i] ?? undefined, locale)) : null
      if (raw && (!date || (dated && this.disabledDate?.(date)))) return drawField()
      const pair = withEnd(current(), i, date)
      // Out of order with the old value of the other end: a new range is being typed. Swapping now would put the old date where nobody typed it.
      if (range && !overnight() && pair[0] && pair[1] && pair[0] > pair[1] && pair[1 - i]!.getTime() === values()[1 - i]?.getTime()) {
        draft = pair
        typed = { over: written(), pair }
        drawField()
      } else commit(pair)
      panel?.show(date)
    }

    const events = new AbortController()
    const { signal } = events
    inputs.forEach((input, i) => {
      input.addEventListener('click', () => open(i), { signal })
      input.addEventListener('blur', (event) => {
        if (panel) return
        readText(i)
        if (!isField(event.relatedTarget)) commitTyped()
      }, { signal })
      input.addEventListener('keydown', (event) => {
        if (event.isComposing || natives[i]!.disabled) return
        if (event.key === 'ArrowDown' && !event.altKey) open(i, true)
        else if (event.key !== 'Enter') return
        else if (input.value.trim() !== shown(i)) readText(i)
        else if (panel) close()
        else open(i)
        event.preventDefault()
      }, { signal })
      natives[i]!.addEventListener('change', drawField, { signal })
    })
    clear.addEventListener('mousedown', (event) => event.preventDefault())
    clear.addEventListener('click', () => {
      commit([null, null])
      close()
    })
    document.addEventListener('reset', (event) => event.target === first.form && setTimeout(() => {
      // A refused pair was never in the native inputs, so the reset does not change them: it is dropped here.
      if (typed && refused(typed.pair)) typed = null
      drawField()
    }), { signal })
    const observer = new MutationObserver(drawField)
    // `name` too: one that the page writes while the pair is refused is taken out as well.
    for (const native of natives) observer.observe(native, { attributes: true, attributeFilter: [...MIRRORED, 'name'] })
    this.#redraw = drawField
    drawField()

    return () => {
      close()
      observer.disconnect()
      events.abort()
      for (const el of [clear, ...inputs, ...Object.values(lines)]) el.remove()
      room(false)
      withhold(false)
      uncover.forEach((back) => back())
      this.classList.remove('ispa-picker--clearable')
      suffix?.querySelector('.ispa-picker__icon')?.classList.remove('ispa-picker__icon--clearable')
      this.#redraw = () => {}
    }
  }
}
