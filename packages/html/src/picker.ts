import { addDays, afterPress, anchorTo, awaitsOtherEnd, bemClasses, CLOSE_ICON, createPickerDraft, datePickerRecipe, focusRefused, formatDate, holdSubmit, isUnderDialog, leavesWindow, markRefused, movePanelFocus, onPressOutside, onRestored, parseDate, pickerPanelRecipe, pickerRecipe, readPickerText, secondOfDay, startOfDay, timeRangePickerRecipe, weekStartOf, type Picker, isImeKey } from '@ispa-tech/element-core'
import { announce, coverNative, draw, escapeText, idOf, IspaElement, mirror, MIRRORED, textOf } from './base.ts'
import { createCalendar, type Pair } from './picker/calendar.ts'
import { createTime } from './picker/time.ts'

/** How each kind writes its value: what a native input of that type has. */
const VALUE: Record<string, string> = {
  date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY', time: 'HH:mm', 'datetime-local': 'YYYY-MM-DD[T]HH:mm',
}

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
 * says "Swapped"; `auto-swap="false"` refuses the pair. `allow-overnight` keeps the two as entered and says "Next day"; it wins.
 *
 * What the picker cannot take stays in its field, with the reason under it: text that is no date, a date that `disabledDate` blocks, half of a range that
 * was chosen in the panel, a refused pair. The native inputs keep what they held, but lose their `name` until the field is right, so the form sends no
 * old value, and both inputs have the reason as their custom validity. The tag sends `ispa:text-error` with the reason as its `detail`, and with an
 * empty string when it is over. A choice that OK did not confirm yet is taken when the form is sent and when the person goes on to another control.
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
    let active = 0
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
    // The time of a time input is of one day, on which no clock changes.
    const base = kind === 'time' ? new Date(2026, 0, 1) : undefined
    const read = (native: HTMLInputElement) => (kind === 'week' ? readWeek(native.value) : (parseDate(native.value, `${VALUE[kind]}:ss`, base) ?? parseDate(native.value, VALUE[kind]!, base)))
    const values = () => [read(first), natives[1] ? read(natives[1]) : null] as Pair
    // The browser checks `min` and `max` itself, but not for a quarter or a year, nor with `novalidate`. Of two inputs, the limits of the first count for
    // an end that has none.
    const blocked = (date: Date, end = active, whole = false) => {
      if (!dated) return false
      const [min, max] = (['min', 'max'] as const).map((name) => (natives[end]?.[name] || first[name]).slice(0, whole ? undefined : 10))
      const own = (limit: string) => write(date).slice(0, limit.length)
      return (!!min && own(min) < min) || (!!max && own(max) > max) || this.disabledDate?.(date) === true
    }

    // --- the order of two times. Read each time, so a change of an attribute counts at once.
    const times = range && kind === 'time'
    const flag = (name: string) => (times && this.hasAttribute(name) ? this.getAttribute(name) !== 'false' : null)
    const overnight = () => flag('allow-overnight') === true
    const refuses = () => !overnight() && flag('auto-swap') === false
    const reversed = ([from, to]: Pair) => !!from && !!to && secondOfDay(from) > secondOfDay(to)
    const refused = (pair: Pair) => refuses() && reversed(pair)
    const wrongWay = ([from, to]: Pair) => !overnight() && !!from && !!to && (times ? reversed([from, to]) : from > to)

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

    let panel: { el: HTMLElement; paint: () => void; show: (date: Date | null, focus?: boolean) => void; close: () => void } | null = null
    // What the native inputs held right after a swap: "Swapped" is said for as long as they do.
    let swapped = ''
    const written = () => natives.map((native) => native.value).join('/')
    const draft = createPickerDraft({
      count: range ? 2 : 1,
      isOpen: () => !!panel,
      value: values,
      show,
      read: (raw, end) => {
        const own = (date: Date) => blocked(date, end, true)
        if (format !== VALUE.week) return readPickerText(raw, { format, kind: dated ? 'datepicker' : 'timepicker', current: values()[end] ?? base ?? null, locale, text, blocked: own })
        const week = readWeek(raw)
        if (!week || show(week) !== raw) return text('ispa.datepicker.invalid', 'Use the format {format}').replace('{format}', show(new Date()))
        return own(week) ? text('ispa.datepicker.blocked', 'This date is not available') : week
      },
      blocked: (date, end) => (blocked(date, end, true) ? text('ispa.datepicker.blocked', 'This date is not available') : ''),
      incomplete: () => (dated ? text('ispa.rangepicker.incomplete', 'Enter both dates') : text('ispa.timepicker.incomplete', 'Enter both times')),
      // An end that the page fixed is not swapped either.
      backwards: (pair) => (refused(pair) || (wrongWay(pair) && natives.some((native) => native.disabled || native.readOnly)) ? text('ispa.timepicker.end_before_start', 'The end is before the start') : ''),
      order: (pair) => (wrongWay(pair) ? [pair[1], pair[0]] : pair),
      allowClear: () => true,
      closed: (end) => !!natives[end]?.disabled || !!natives[end]?.readOnly,
      openEnded: true,
      awaits: (pair, end) => !overnight() && awaitsOtherEnd(pair, values(), end, times ? secondOfDay : undefined),
      /** Writes the values into the native inputs. */
      commit: (pair, entered) => {
        const changed = natives.filter((native, i) => {
          if (write(pair[i]!) === write(read(native)) && (pair[i] || !native.value)) return false
          native.value = write(pair[i]!)
          return true
        })
        swapped = pair[0] !== entered[0] && flag('auto-swap') === true ? written() : ''
        drawField()
        changed.forEach(announce)
      },
      changed: () => {
        drawField()
        panel?.paint()
      },
    })
    const out = () => natives.every((native) => native.matches(':disabled'))
    const problems = () => (out() ? ['', ''] : draft.problems())

    // The line after the end and the reason under the field, drawn only for a picker that can say something: the hint from the start, the reason from the
    // first use of the field. Each is there before it has a text, so that a screen reader hears it change.
    let touched = false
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
      el.className = message ? (part === 'hint' ? orderLook.hint! : look.error!) : ''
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
    // While the fields show what was refused, the form must not send what the native inputs still hold. They lose their names for that time:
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
    // The reason moves what is under the field, so it waits until the press that caused it has ended.
    let reason = ''
    let said = ''
    let later = () => {}
    const say = (next: string) => {
      if (next === reason) return
      later()
      reason = next
      const put = () => {
        said = reason
        drawReason()
      }
      if (next) later = afterPress(put)
      else put()
    }
    const drawReason = () => {
      line('error', refuses() || touched || !!said, said)
      room(refuses() || !!said)
    }
    let told = ''
    const tell = (message: string) => {
      told = message
      this.dispatchEvent(new CustomEvent('ispa:text-error', { bubbles: true, detail: message }))
    }
    const drawState = () => {
      const pair = draft.shown() as Pair
      const wrong = problems()
      const message = wrong.find(Boolean) ?? ''
      // A pair of the page in the wrong order is marked too; it is still the value, and is sent. One that is being chosen is not.
      const order = refused(pair) ? text('ispa.timepicker.end_before_start', 'The end is before the start') : ''
      markRefused(inputs, wrong)
      markRefused(natives, wrong)
      withhold(!!message || (!!order && draft.chosen()))
      if (times) {
        const nextDay = overnight() && reversed(pair) ? text('ispa.timepicker.next_day', 'Next day') : ''
        const swap = !overnight() && swapped === written() && !draft.typed() ? text('ispa.timepicker.swapped', 'Swapped') : ''
        line('hint', overnight() || flag('auto-swap') === true, nextDay || swap)
      }
      say(message || order)
      drawReason()
      // `mirror` has just written what the native input says about itself; this adds to it.
      const describe = (i: number, el?: HTMLElement) => el && inputs[i]!.setAttribute('aria-describedby', [inputs[i]!.getAttribute('aria-describedby'), idOf(el)].filter(Boolean).join(' '))
      if (lines.hint?.textContent) describe(1, lines.hint)
      ;[wrong[0], wrong[1] || order].forEach((problem, i) => {
        if (!problem) return
        describe(i, lines.error)
        inputs[i]!.setAttribute('aria-invalid', 'true')
      })
      if (message !== told) tell(message)
    }
    // What the fields were given last: text that differs was typed, also when no event told of it.
    const drawn: string[] = []
    const readTyping = () => inputs.forEach((input, i) => input.value !== drawn[i] && draft.input(i as 0 | 1, input.value))

    const drawField = () => {
      draft.sync()
      // The field shows the value that is sent when the page disables the picker.
      if (out() && draft.ahead()) return draft.cancel()
      inputs.forEach((input, i) => {
        drawn[i] = draft.text(i as 0 | 1)
        if (input.value !== drawn[i]) input.value = drawn[i]!
        input.readOnly = natives[i]!.readOnly
        input.setAttribute('aria-expanded', String(!!panel))
        input.classList.toggle(`ispa-${dated ? '' : 'time-'}range-picker__current`, range && !!panel && i === active)
        mirror(natives[i]!, input)
      })
      drawState()
      const canClear = this.hasAttribute('clearable') && natives.some((native) => native.value && !native.disabled && !native.readOnly)
      this.classList.toggle('ispa-picker--clearable', canClear)
      suffix?.querySelector('.ispa-picker__icon')?.classList.toggle('ispa-picker__icon--clearable', canClear)
      if (canClear) suffix?.prepend(clear)
      else clear.remove()
    }

    const locked = () => natives.every((native) => native.disabled || native.readOnly)

    // --- the panel
    const open = (which = active, focus = false) => {
      if (locked()) return
      active = which
      if (!panel) {
        swapped = ''
        touched = true
        draft.open()
        panel = build()
        this.setAttribute('data-open', '')
      }
      drawField()
      const pending = draft.pending()
      panel.show(pending[active] ?? (range ? pending[1 - active]! : null), focus)
    }
    const close = (focus = false) => {
      if (!panel) return
      panel.close()
      panel = null
      this.removeAttribute('data-open')
      drawField()
      if (focus) inputs[active]!.focus()
    }
    /** Tab: the focus may only be going to the other field, so the blur decides about the draft. */
    const tabOut = (focus = false) => {
      readTyping()
      draft.keep()
      close(focus)
    }
    const isField = (target: EventTarget | null) => inputs.includes(target as HTMLInputElement)

    const build = () => {
      const parts = bemClasses(datePickerRecipe).parts
      const el = draw(`<div class="${bemClasses(pickerPanelRecipe, { padded: true }).root}" role="dialog" popover="manual"><div class="${parts.body}"><div class="${parts.main}"><div class="${parts.panels}"></div></div></div></div>`)
      el.setAttribute('aria-label', dated ? text('ispa.datepicker.calendar', 'Calendar') : text('ispa.timepicker.panel', 'Time'))
      for (const input of inputs) input.setAttribute('aria-controls', idOf(el))
      const main = el.querySelector(`.${parts.main}`)!
      const choose = (next: (pair: Pair) => Pair) => {
        readTyping()
        draft.take(active as 0 | 1, next)
      }
      const put = (date: Date) => choose((pair) => (active ? [pair[0], date] : [date, range ? pair[1] : null]))
      const calendar = dated
        ? createCalendar({
            picker: (kind === 'datetime-local' ? 'date' : kind) as Picker, locale, weekStart, text, blocked,
            selected: () => (range ? null : draft.pending()[0]),
            range: range ? () => draft.pending() as Pair : undefined,
            pick: (date) => {
              if (kind === 'week') date = addDays(date, -((date.getDay() + 6) % 7))
              const from = draft.pending()[active] ?? values()[active]
              if (timed) date = new Date(date.getFullYear(), date.getMonth(), date.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)
              readTyping()
              const next = draft.chooseDay(active as 0 | 1, date)
              calendar!.show(date)
              if (next >= 0) return open(next)
              if (timed) return
              draft.commit(draft.pending())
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
            draft.commit([from ?? null, to ?? null])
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
          if (timed) {
            put(date)
            return panel?.show(date)
          }
          draft.commit([startOfDay(date), null])
          close(true)
        })
      ok?.addEventListener('click', () => {
        // The start of two times goes on to the end; by keyboard the focus goes to its columns.
        if (range && !dated && active === 0 && !natives[1]!.disabled && !natives[1]!.readOnly) return open(1, el.contains(document.activeElement))
        readTyping()
        if (draft.confirm()) close(true)
      })

      const paint = () => {
        calendar?.paint()
        const pending = draft.pending() as Pair
        time?.show(pending[active] ?? null)
        if (ok) ok.disabled = range && dated ? !draft.complete() : !pending[active] || (active === 1 && refused(pending))
      }
      // A press in the panel leaves the focus in the field.
      el.addEventListener('mousedown', (event) => event.preventDefault())
      const stopPresses = onPressOutside((event) => event.composedPath().includes(this), () => {
        readTyping()
        draft.submit()
        close()
      })
      document.addEventListener('keydown', onKey, true)
      this.append(el)
      el.showPopover()
      const unplace = anchorTo(this, el, { placement: 'bottom-start', offset: 4 })
      return {
        el, paint,
        show: (date: Date | null, focus = false) => {
          paint()
          calendar?.show(date ?? startOfDay(new Date()), focus)
          if (!calendar) time!.show(draft.pending()[active] ?? null, focus)
        },
        close: () => {
          stopPresses()
          document.removeEventListener('keydown', onKey, true)
          unplace()
          el.remove()
        },
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (isImeKey(event)) return
      const inside = panel!.el.contains(document.activeElement)
      if (event.key === 'Escape') {
        // A modal dialog over the panel takes the key: it closes first.
        if (isUnderDialog(panel!.el, event)) return
        // Used up here, so a dialog around the field stays open.
        event.preventDefault()
        event.stopPropagation()
        draft.cancel()
        close(true)
      } else if (event.key === 'Tab' && inside) {
        if (movePanelFocus(panel!.el, event.shiftKey)) event.preventDefault()
        // Closed with the focus on the field, so the browser's own Tab goes on from there.
        else tabOut(true)
      } else if (event.key === 'Tab' && this.contains(document.activeElement)) tabOut()
    }

    // --- typing: Enter and leaving the field read the text; what does not fit stays, with the reason
    const readText = (i: number) => {
      if (natives[i]!.readOnly || !draft.unread(i as 0 | 1)) return false
      draft.read(i as 0 | 1)
      panel?.show(draft.pending()[i] ?? null)
      return true
    }

    const events = new AbortController()
    const { signal } = events
    inputs.forEach((input, i) => {
      input.addEventListener('click', () => open(i), { signal })
      input.addEventListener('input', () => {
        touched = true
        draft.input(i as 0 | 1, input.value)
      }, { signal })
      input.addEventListener('blur', (event) => {
        if (panel || leavesWindow(input)) return
        readTyping()
        if (isField(event.relatedTarget)) readText(i)
        else draft.settle()
      }, { signal })
      input.addEventListener('keydown', (event) => {
        if (isImeKey(event) || natives[i]!.disabled) return
        readTyping()
        if (event.key === 'ArrowDown' && !event.altKey) open(i, true)
        else if (event.key === 'Escape' && !panel && draft.ahead()) {
          // With the panel closed: only the text goes back, and a dialog around the field stays open.
          event.stopPropagation()
          draft.cancel()
        } else if (event.key !== 'Enter') return
        else if (readText(i)) {
          // Read: the panel, if there is one, shows it.
        } else if (draft.chosen()) {
          draft.submit()
          if (!draft.message()) close()
        } else if (panel) close()
        else open(i)
        event.preventDefault()
      }, { signal })
      natives[i]!.addEventListener('change', drawField, { signal })
    })
    clear.addEventListener('mousedown', (event) => event.preventDefault())
    clear.addEventListener('click', () => {
      draft.commit([null, null])
      close()
    })
    // What was typed or refused was never in the native inputs, so the reset does not change them: it is dropped here.
    document.addEventListener('reset', (event) => event.target === first.form && setTimeout(draft.cancel), { signal })
    const freeForm = first.form && holdSubmit(first.form, {
      message: () => problems().find(Boolean) ?? '',
      typing: () => {
        readTyping()
        return !out() && draft.ahead()
      },
      settle: draft.submit,
      focus: () => focusRefused(inputs, problems()),
      report: tell,
    })
    const observer = new MutationObserver(drawField)
    // `name` too: one that the page writes while the pair is refused is taken out as well.
    for (const native of natives) observer.observe(native, { attributes: true, attributeFilter: [...MIRRORED, 'name'] })
    this.#redraw = drawField
    drawField()
    const stopRestored = onRestored(this, drawField)

    return () => {
      close()
      freeForm?.()
      later()
      markRefused(natives, [])
      if (told) tell('')
      observer.disconnect()
      events.abort()
      stopRestored()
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
