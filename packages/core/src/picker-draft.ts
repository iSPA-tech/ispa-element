import { formatDate, parseDate, readDateText } from './calendar.ts'

// What the date and time pickers of the web adapters share about text and choices that are not the value yet: how a text is read, what is kept and
// what is refused, and how a form is kept from sending the old value in the place of what the fields show.

export type PickerPair = [Date | null, Date | null]
type End = 0 | 1

const hasTime = (format: string) => /[Hhms]/.test(format.replace(/\[[^\]]*\]/g, ''))

/**
 * @internal Not part of the public API: it is here for the adapters, and may change or go without a release note.
 * The date that a typed text names, or why it is not taken: a blocked date, or text that does not fit the format. What the format does not show,
 * the year of `D MMM` or the day of a time, comes from `current`; without one it is of today.
 *
 * `inputFormats` are other ways to type it. `format` comes first, because the field shows it. When it does not fit, the others have to name one and
 * the same date: a text that two of them read as two dates is refused, never guessed.
 */
export function readPickerText(
  raw: string,
  options: { format: string; inputFormats?: readonly string[]; kind?: 'datepicker' | 'timepicker'; current: Date | null; locale: string; blocked?: (date: Date) => boolean; text: (key: string, fallback: string) => string },
): Date | string {
  const { format, inputFormats = [], kind = 'datepicker', current, locale, blocked, text } = options
  const from = current ?? new Date()
  const fits = (as: string) => {
    const found = readDateText(raw, as, from, locale)
    if (!found || found.halves) return null
    // A day typed into a field with a time keeps the time, as a day chosen in the panel does.
    if (current && as !== format && !hasTime(as) && hasTime(format)) {
      const { date } = found
      return { ...found, date: new Date(date.getFullYear(), date.getMonth(), date.getDate(), current.getHours(), current.getMinutes(), current.getSeconds()) }
    }
    return found
  }
  let read = fits(format)
  if (!read) {
    const others = inputFormats.map(fits).filter((found) => found !== null)
    if (others.every((found) => found.date.getTime() === others[0]!.date.getTime())) read = others[0] ?? null
  }
  if (read) return read.skipped || blocked?.(read.date) ? text('ispa.datepicker.blocked', 'This date is not available') : read.date
  const today = new Date()
  const example = formatDate(today, format, locale)
  // A week shows and cannot be typed: no format to name.
  if (!parseDate(example, format, today, locale)) return text('ispa.datepicker.choose', 'Choose it in the calendar')
  // Nobody knows `MMM`: a format with a name is shown by an example.
  return text(`ispa.${kind}.invalid`, 'Use the format {format}').replace('{format}', () => (/MMM/.test(format) ? example : format))
}

/** What a person entered and the page does not have as its value yet. */
export type PickerDraftState = {
  /** The value it was entered over: it goes when the page has another one. */
  over: string
  /** What the open panel works on. */
  pending: PickerPair
  /** A pair that stays in its fields until it is complete or the focus leaves the control. */
  typed: PickerPair | null
  /** Text that was not read yet, or was refused. */
  raw: [string | null, string | null]
  /** Why. It goes with the next key, while the text stays. */
  problem: [string, string]
  /** A choice in the panel waits for its other end. */
  unfinished: boolean
  /** The pair that was given to the page last, until the page answers. */
  given: string
}

export type PickerDraftOptions = {
  /** One field, or a start and an end. */
  count: 1 | 2
  isOpen: () => boolean
  /** The value of the page. */
  value: () => PickerPair
  show: (date: Date | null) => string
  /** The date of a text, or why it is refused. */
  read: (raw: string, end: End) => Date | string
  /** Why a date is not taken as an end of the pair; empty when it is. It is asked before each commit of a draft, for an end that is not the value. */
  blocked?: (date: Date, end: End) => string
  /** What a field says when only the other one has a date. */
  incomplete?: () => string
  /** Why a pair is refused as a whole, such as an end before the start; empty when it is not. */
  backwards?: (pair: PickerPair) => string
  /** The pair as it becomes the value. */
  order?: (pair: PickerPair) => PickerPair
  allowClear: () => boolean
  /** The page disabled this end: nobody can enter it, so the pair is complete without it. */
  closed?: (end: End) => boolean
  /** Each end is a value of its own: a start that is typed without an end is taken. A choice in the panel still wants both. */
  openEnded?: boolean
  /** A typed end that is out of order with the old value of the other end. */
  awaits?: (pair: PickerPair, end: End) => boolean
  /** The pair is the value now; two nulls clear it. `entered` is the pair before `order`. */
  commit: (pair: PickerPair, entered: PickerPair) => void
  /** Something that the fields or the panel show has changed. */
  changed: () => void
}

/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. The pair after a day was chosen for `end`: a new start asks for a new end, unless the end was chosen first or the page disabled it. */
export const dayInPair = (pair: PickerPair, end: End, date: Date, closed?: (end: End) => boolean): PickerPair =>
  end ? [pair[0], date] : [date, pair[0] && !closed?.(1) ? null : pair[1]]

const keyOf = (pair: PickerPair) => pair.map((date) => date?.getTime()).join()

export type PickerDraft = ReturnType<typeof createPickerDraft>

/**
 * The draft of a picker with one or two fields. Text is read by Enter and when the field is left; what cannot be read stays, with a reason. A choice in
 * the panel stays while the panel is open. `leave` decides about both when the panel closes, and `submit` when a form asks: a complete draft
 * becomes the value, half a pair and refused text wait in their fields, and nothing falls back to the old value without a word.
 *
 * `box` holds the state, for an adapter that makes the functions anew at each render.
 */
export function createPickerDraft(options: PickerDraftOptions, box: { current: PickerDraftState | null } = { current: null }) {
  const { isOpen, value, show, allowClear, changed } = options
  const range = options.count === 2
  const ENDS: End[] = range ? [0, 1] : [0]
  const fresh = (): PickerDraftState => ({ over: keyOf(value()), pending: [...value()], typed: null, raw: [null, null], problem: ['', ''], unfinished: false, given: '' })
  const now = (): PickerDraftState => {
    const state = box.current
    if (!state) return fresh()
    if (state.over === keyOf(value())) return state
    // The page has another value. An open panel follows it, unless something was chosen in it since.
    if (!isOpen()) return fresh()
    const pending = keyOf(state.pending)
    if (pending === state.given) return { ...fresh(), given: keyOf(value()) }
    return pending === state.over ? fresh() : { ...fresh(), pending: state.pending }
  }
  const set = (patch: Partial<PickerDraftState>) => (box.current = { ...now(), ...patch })
  const put = <T>(pair: [T, T], end: End, one: T): [T, T] => (end ? [pair[0], one] : [one, pair[1]])

  /** What the fields show, apart from text: a range shows the pair that is being chosen, one field shows its value until OK. */
  const shown = (): PickerPair => (!range ? value() : isOpen() ? now().pending : (now().typed ?? value()))
  const text = (end: End) => now().raw[end] ?? show(shown()[end])
  const unread = (end: End) => {
    const raw = now().raw[end]
    return raw !== null && raw.trim() !== show(shown()[end])
  }
  const anyUnread = () => ENDS.some(unread)
  /** The open panel holds a choice that is not the value. */
  const chosen = () => isOpen() && ![now().over, now().given].includes(keyOf(now().pending))
  /** The end that still has to be entered, or -1. */
  const lacks = (pair: PickerPair) => (range ? pair.findIndex((date, i) => !date && !options.closed?.(i as End)) : -1)
  const missing = (pair: PickerPair) => (options.openEnded && !now().unfinished ? -1 : lacks(pair))

  function input(end: End, raw: string) {
    set({ raw: put(now().raw, end, raw === show(shown()[end]) ? null : raw), problem: put(now().problem, end, '') })
    changed()
  }
  function cancel() {
    box.current = fresh()
    changed()
  }
  /** False when the pair is refused: it then stays in the fields. */
  function commit(entered: PickerPair): boolean {
    if (options.backwards?.(entered)) {
      set({ typed: entered, pending: entered, raw: [null, null], problem: ['', ''] })
      changed()
      return false
    }
    const pair = options.order?.(entered) ?? entered
    box.current = { ...fresh(), pending: pair, given: keyOf(pair) }
    options.commit(pair, entered)
    changed()
    return true
  }
  /** Why the ends of a draft are not taken. The value of the page is not asked about: the person did not enter it. */
  const refusals = (pair: PickerPair): [string, string] => {
    const why = ENDS.map((end) => (pair[end] && pair[end].getTime() !== value()[end]?.getTime() ? (options.blocked?.(pair[end], end) ?? '') : ''))
    return [why[0]!, why[1] ?? '']
  }
  /** What a person entered becomes the value, or stays in the fields with the reason. */
  function accept(pair: PickerPair): boolean {
    const problem = refusals(pair)
    if (!problem.some(Boolean)) return commit(pair)
    set({ pending: pair, problem, ...(range ? { typed: pair, raw: [null, null] } : { raw: [show(pair[0]), null] }) })
    changed()
    return false
  }
  /** Reads the text of one field. With `hold` the pair stays a draft. */
  function read(end: End, hold = false) {
    const raw = text(end).trim()
    const other: End = end ? 0 : 1
    const old = value()[end]
    if (!raw && !(range && text(other).trim())) {
      if (allowClear() && value().some(Boolean)) commit([null, null])
      else cancel()
      return
    }
    // An end that was emptied beside a filled one is missing. The text of the value is the value, with what the field does not show, and also when it
    // could not be typed now.
    const date = !raw ? (options.openEnded ? null : (options.incomplete?.() ?? '')) : old && raw === show(old) ? old : options.read(raw, end)
    if (typeof date === 'string') {
      set({ raw: put(now().raw, end, raw), problem: put(now().problem, end, date) })
      return changed()
    }
    const next = range ? put(shown(), end, date) : ([date, null] as PickerPair)
    const waits = range && unread(other)
    set({ raw: put(now().raw, end, null), problem: range && waits ? put(now().problem, end, '') : ['', ''] })
    if (!date || next.every(Boolean)) set({ unfinished: false })
    if (keyOf(next) === keyOf(value())) set({ typed: null, pending: next })
    else if (!range || (missing(next) < 0 && !hold && !waits && !options.awaits?.(next, end))) return void accept(next)
    else set({ typed: next, pending: next })
    changed()
  }
  const readAll = () => ENDS.forEach((end) => unread(end) && read(end, true))
  /** The focus leaves the control: everything is read, and a complete draft becomes the value. */
  function settle() {
    readAll()
    const { typed } = now()
    if (!typed || anyUnread()) return
    const at = missing(typed)
    if (at >= 0) set({ problem: put(refusals(typed), at as End, options.incomplete?.() ?? '') })
    else if (keyOf(typed) !== keyOf(value())) return void accept(typed)
    else set({ typed: null })
    changed()
  }
  /** Before the panel closes on Tab: a choice in it stays as if it was typed. The focus may only be going to the other field. */
  function keep() {
    readAll()
    // Text that was typed after the choice counts, also when it is refused.
    if (!chosen() || (!range && anyUnread())) return
    const { pending } = now()
    if (range) set({ typed: pending })
    else accept(pending)
  }
  /** What the fields and the panel show counts: a form asks for the value, or the person leaves the control, also by a press on the empty page. */
  function submit() {
    keep()
    settle()
  }
  /** A choice in the panel for one end: it replaces the text of that field, and the text of the other one is read. */
  function take(end: End, choose: (pair: PickerPair) => PickerPair) {
    const other: End = end ? 0 : 1
    if (range && unread(other)) read(other, true)
    // The old value of an end whose text was refused is not used.
    const waits = range && unread(other)
    const pending = choose(waits ? put(now().pending, other, null) : now().pending)
    set({
      pending, typed: now().typed && pending, unfinished: range && lacks(pending) >= 0,
      raw: put(waits ? now().raw : [null, null], end, null), problem: put(waits ? now().problem : ['', ''], end, ''),
    })
    changed()
  }
  /** A day in the panel. A new start asks for a new end, unless the end was chosen first or is fixed. Gives the end to choose next, or -1. */
  function chooseDay(end: End, date: Date): End | -1 {
    take(end, (pair) => dayInPair(pair, end, date, options.closed))
    return lacks(now().pending) as End | -1
  }
  /** OK. Gives the pair that is the value now, or null when there is nothing to confirm or it was refused. */
  function confirm(): PickerPair | null {
    readAll()
    if (anyUnread()) return null
    const pair = range || now().pending[0] ? now().pending : value()
    if (!pair.some(Boolean) || (!options.openEnded && lacks(pair) >= 0)) return null
    // Text that was read a moment ago is the value already.
    if (now().given === keyOf(pair)) return pair
    return accept(pair) ? now().pending : null
  }
  const problems = (): [string, string] => {
    const { problem, typed } = now()
    return [problem[0], problem[1] || (typed ? (options.backwards?.(typed) ?? '') : '')]
  }
  return {
    text, shown, unread, input, read, settle, keep, submit, take, chooseDay, confirm, cancel, commit, problems,
    pending: () => now().pending,
    /** The panel holds all that OK needs. */
    complete: () => now().pending.some(Boolean) && lacks(now().pending) < 0,
    /** The pair that stays in its fields. */
    typed: () => now().typed,
    /** The panel opens on what the fields show. */
    open() {
      set({ pending: now().typed ?? [...value()], given: '' })
      changed()
    },
    /** The page got a value and did not render it yet. */
    unanswered: () => !!box.current?.given && box.current.given !== keyOf(value()),
    /** The page may have another value: a draft over the old one is gone for good. */
    sync: () => void (box.current = now()),
    message: () => problems().find(Boolean) ?? '',
    /** The open panel holds a choice that Enter can confirm; an end that was typed alone only waits for the other one. */
    chosen: () => chosen() && (!range || now().unfinished || lacks(now().pending) < 0),
    /** The fields or the panel hold something that is not the value. */
    ahead: () => anyUnread() || !!now().typed || chosen(),
  }
}

/**
 * Calls `act` for a press outside a picker. A finger may only start to scroll: nothing happens until it is lifted, and nothing at all when the browser
 * takes the gesture over. A press on the label of a field is one on the picker. Returns the way to stop.
 */
export function onPressOutside(isInside: (event: Event) => boolean, act: () => void): () => void {
  let forget = () => {}
  const onDown = (event: Event) => {
    forget()
    const labels = event.composedPath().filter((el): el is HTMLLabelElement => el instanceof HTMLLabelElement)
    if (isInside(event) || labels.some((label) => label.control?.getAttribute('aria-expanded') === 'true')) return
    const { pointerType, pointerId } = event as PointerEvent
    if (pointerType !== 'touch') return act()
    const onEnd = (end: Event) => {
      if ((end as PointerEvent).pointerId !== pointerId) return
      forget()
      if (end.type === 'pointerup') act()
    }
    for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, onEnd, true)
    forget = () => ['pointerup', 'pointercancel'].forEach((type) => document.removeEventListener(type, onEnd, true))
  }
  document.addEventListener('pointerdown', onDown, true)
  return () => {
    forget()
    document.removeEventListener('pointerdown', onDown, true)
  }
}

/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. Another window came to the front: the field loses the focus and is still where the person is. */
export const leavesWindow = (field: EventTarget | null): boolean => document.activeElement === field && !document.hasFocus()

/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. The day of a time that is written in `format`: one on which no clock changes, so that each time exists, or today where the text also has the date. */
export const timeDay = (format: string): Date => (/[YMDQWG]/.test(format.replace(/\[[^\]]*\]/g, '')) ? new Date() : new Date(2026, 0, 1))

// `keyup`: a button is active too while Space is held on it. `contextmenu`: on a Mac the menu of the system can take the release.
const RELEASES = ['pointerup', 'pointercancel', 'mouseup', 'dragend', 'contextmenu', 'keyup'] as const
/**
 * @internal Not part of the public API: it is here for the adapters, and may change or go without a release note.
 * Runs `show` when nothing on the page is pressed any more, after the click that ends the press: at once when nothing is. The press that leaves a field also makes its message appear, and the message moves what is under
 * it: the button would not be under the pointer any more and get no click. Returns the way to call it off.
 */
export function afterPress(show: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
    RELEASES.forEach((type) => document.removeEventListener(type, onRelease, true))
  }
  const onRelease = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      stop()
      show()
    })
  }
  if (document.querySelector(':active')) RELEASES.forEach((type) => document.addEventListener(type, onRelease, true))
  else show()
  return stop
}

const marked = new WeakMap<HTMLInputElement, string>()
/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. Gives the inputs the reasons as their custom validity, which stops the submit of a form that the browser checks. */
export function markRefused(inputs: ReadonlyArray<HTMLInputElement | null | undefined>, problems: readonly string[]): void {
  inputs.forEach((input, i) => {
    const reason = problems[i] ?? ''
    // A validity that the page gave the input itself stays.
    if (!input || (marked.get(input) ?? '') === reason) return
    marked.set(input, reason)
    input.setCustomValidity(reason)
  })
}
/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. Focuses the first input that has a reason, or the other one when that is disabled. False when none took the focus, as in a hidden tab. */
export function focusRefused(inputs: ReadonlyArray<HTMLInputElement | null | undefined>, problems: readonly string[]): boolean {
  const at = problems.findIndex(Boolean)
  ;(inputs[at]?.disabled ? inputs.find((el) => el && !el.disabled) : inputs[at])?.focus()
  return inputs.includes(document.activeElement as HTMLInputElement)
}

/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. A control whose fields can show something that is not its value. */
export type HeldText = {
  /** Why the text was refused; empty when it was not. */
  message: () => string
  /** The fields show something that is not the value: it was not read yet, or it was refused. */
  typing: () => boolean
  /** Reads it. */
  settle: () => void
  focus: () => boolean
  /** Tells the page the reason. */
  report: (message: string) => void
  /** The form asks the control itself. */
  asked?: () => boolean
  /** Waits until the page shows the value that `settle` gave it. Left out when it does so at once. */
  rendered?: () => Promise<unknown>
}
type Submitting = { members: Set<HeldText>; /** The submit that waits for the page to render. */ waits?: { by: HTMLElement | null }; again?: boolean }
const submitting = new WeakMap<HTMLFormElement, Submitting>()

/**
 * All pickers of one form answer a submit together, also with `novalidate`. Text that is still being typed is read first. Where the page has the
 * new value only with its next render, the submit is stopped and made again after that. The second one reads nothing, so it cannot cause a third.
 */
function onSubmit(event: SubmitEvent) {
  const form = event.currentTarget as HTMLFormElement
  const state = submitting.get(form)!
  const stop = () => {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  // The page submits as the value changes, or twice in one task: one submit for all of them, by the button pressed last.
  if (state.waits) {
    if (event.submitter) state.waits.by = event.submitter
    return stop()
  }
  const members = [...state.members].filter((member) => !member.asked?.())
  let read: HeldText[] = []
  if (!state.again) {
    state.waits = { by: event.submitter }
    try {
      read = members.filter((member) => member.typing())
      read.forEach((member) => member.settle())
    } catch (error) {
      // A function of the page threw, such as `disabledDate`: the old value is not sent, and the next submit starts again.
      state.waits = undefined
      stop()
      throw error
    }
  }
  const waits = state.waits
  state.waits = undefined
  const refused = members.filter((member) => member.message())
  // `formnovalidate` on the button that was pressed: the page wants the form as it is.
  if (refused.length && !(event.submitter as HTMLButtonElement | null)?.formNoValidate) {
    stop()
    // One that is not on the page now, as in a step that is held back, shows nothing: the page hears the reason again.
    if (!refused.some((member) => member.focus())) refused.forEach((member) => member.report(member.message()))
    return
  }
  // Each of them answers in its own time, and the submit has the values of all.
  const waiting = read.filter((member) => !member.message()).flatMap((member) => member.rendered ?? [])
  if (!waiting.length) return
  stop()
  state.waits = waits
  const over = () => (state.waits = undefined)
  // A form ignores `requestSubmit()` while its submit event is still going round, as in a microtask of a press: then from a task of its own.
  void Promise.all(waiting.map((rendered) => rendered())).then(() => (event.eventPhase ? new Promise((done) => setTimeout(done)) : undefined)).then(() => {
    over()
    const by = waits?.by ?? undefined
    // What the person submitted is not there any more.
    if (!form.isConnected || !read.every((member) => state.members.has(member)) || (by && (by as HTMLButtonElement).form !== form)) return
    state.again = true
    try {
      form.requestSubmit(by)
    } finally {
      state.again = false
    }
  }, over)
}

/** Keeps `form` from sending the old value while the fields of `member` show something else. Returns the way out. */
export function holdSubmit(form: HTMLFormElement, member: HeldText): () => void {
  const state = submitting.get(form) ?? { members: new Set<HeldText>() }
  submitting.set(form, state)
  if (!state.members.size) form.addEventListener('submit', onSubmit, true)
  state.members.add(member)
  return () => {
    state.members.delete(member)
    if (!state.members.size) form.removeEventListener('submit', onSubmit, true)
  }
}
