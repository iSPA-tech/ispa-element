import { leavesWindow } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type Ref } from 'vue'

export type Pair = [Date | null, Date | null]
type End = 0 | 1

const times = (pair: Pair) => pair.map((d) => d?.getTime()).join()
const ENDS = [0, 1] as const

/**
 * The draft of a two-field picker. `pending` is what the open panel works on; `typed` is a draft that stays in the fields after
 * the panel closed. Escape drops both. A complete draft is committed when the focus leaves the control, by Tab or by a press anywhere else, and when a
 * form asks. Text that was refused, and an end that is missing, wait in their fields: the value does not change, and `problem` says why.
 */
export function useRangeDraft(options: {
  committed: Readonly<Ref<Pair>>
  isOpen: Ref<boolean>
  pending: Ref<Pair>
  inputs: Ref<HTMLInputElement[]>
  show: (d: Date | null) => string
  /** Everything else that changes the text of a date: the format and the locale. */
  formatting: () => unknown
  /** The date of a text, or why it is refused. */
  parse: (raw: string, end: End) => Date | string
  /** What a field says when only the other one has a date. */
  incomplete: () => string
  allowClear: () => boolean
  /** The page disabled this end: nobody can enter it, so the pair is complete without it. */
  closed: (end: End) => boolean
  /** A typed end that is out of order with the old value of the other end. */
  awaits: (pair: Pair, end: End) => boolean
  /** False when the pair is refused as a whole. */
  commit: (pair: Pair | null) => boolean | void
  /** Why a date is not taken; empty when it is. It is asked before each commit, for an end that is not the value. */
  blocked?: (date: Date) => string
}) {
  const { committed, isOpen, pending, inputs, show } = options
  const texts = ref<[string, string]>(['', ''])
  // One end typed while the other is still missing, or a pair that is not committed: it stays in its fields.
  const typed = ref<Pair | null>(null)
  // Why an end is not taken. The message goes with the next key, while the text stays refused until it is read again: until then the old value of
  // that end is not used.
  const problem = ref<[string, string]>(['', ''])
  const refused = ref<[boolean, boolean]>([false, false])
  // The texts of a pair that was just committed: the page answers with the new value on the next tick.
  let taken: string[] | null = null

  function forget() {
    typed.value = null
    problem.value = ['', '']
    refused.value = [false, false]
  }
  watch(
    () => times(committed.value),
    (_, before) => {
      forget()
      // An open panel in which nothing was chosen follows the page.
      if (isOpen.value && times(pending.value) === before) pending.value = [...committed.value]
    },
  )
  // The fields show the pair being chosen while the panel is open, and the value (or the draft that was left) otherwise.
  const shown = computed<Pair>(() => (isOpen.value ? pending.value : (typed.value ?? committed.value)))
  const refresh = () => (texts.value = ENDS.map((i) => (refused.value[i] ? texts.value[i] : show(shown.value[i]))) as [string, string])
  // The times and not the objects: a page that makes the value anew at each render would take the text from under the person who types.
  watch([() => times(shown.value), options.formatting], refresh, { immediate: true })
  const changedText = (i: End) => refused.value[i] || (texts.value[i].trim() !== show(shown.value[i]) && texts.value[i].trim() !== taken?.[i])

  /** The pair is the value now, or none is. */
  function accept(pair: Pair) {
    forget()
    pending.value = pair
    texts.value = [show(pair[0]), show(pair[1])]
    taken = [...texts.value]
    void nextTick(() => {
      taken = null
      refresh()
    })
  }
  function cancel() {
    forget()
    pending.value = [...committed.value]
    // At once: the blur that follows a press outside must not find the typed text.
    texts.value = [show(committed.value[0]), show(committed.value[1])]
  }
  /** The end that still has to be entered, or -1. */
  const missing = (pair: Pair) => pair.findIndex((date, i) => !date && !options.closed(i as End))
  /** What a person entered becomes the value, or stays in the fields with the reason. False when it is refused. */
  function take(pair: Pair): boolean {
    const why = ENDS.map((i) => (pair[i] && pair[i].getTime() !== committed.value[i]?.getTime() && options.blocked?.(pair[i])) || '') as [string, string]
    if (!why.some(Boolean)) return options.commit(pair) !== false
    typed.value = pending.value = pair
    problem.value = why
    void nextTick(refresh)
    return false
  }
  /** Reads the text of one field. With `hold` the pair stays a draft. */
  function readText(i: End, hold = false) {
    const raw = texts.value[i].trim()
    const other = i === 0 ? 1 : 0
    if (!raw && !texts.value[other].trim()) return options.allowClear() && committed.value.some(Boolean) ? options.commit(null) : cancel()
    const old = committed.value[i]
    // An end that was emptied beside a filled one is missing. The text of the value is the value, with the time that the field does not show, and also
    // when it could not be typed now.
    const date = !raw ? options.incomplete() : old && raw === show(old) ? old : options.parse(raw, i)
    if (typeof date === 'string') {
      problem.value[i] = date
      refused.value[i] = true
      return
    }
    refused.value[i] = false
    problem.value = ENDS.map((end) => (refused.value[end] ? problem.value[end] : '')) as [string, string]
    const next: Pair = [...shown.value]
    next[i] = date
    if (times(next) === times(committed.value)) {
      typed.value = null
      pending.value = next
    } else if (missing(next) < 0 && !hold && !refused.value[other] && !options.awaits(next, i)) return void take(next)
    else typed.value = pending.value = next
    void nextTick(refresh)
  }
  /** The focus leaves the control: everything is read, and a complete draft becomes the value. */
  function settle() {
    for (const i of ENDS) if (changedText(i)) readText(i, true)
    const draft = typed.value
    if (!draft || refused.value.some(Boolean)) return
    const at = missing(draft)
    if (at >= 0) problem.value[at as End] = options.incomplete()
    else if (times(draft) !== times(committed.value)) take(draft)
    // The value again: nothing is left to read.
    else typed.value = null
  }
  const unread = () => !!typed.value || ENDS.some(changedText)
  /** The fields show something that is not the value: typed text, or a pair that is being chosen in the open panel. */
  const ahead = () => unread() || (isOpen.value && times(pending.value) !== times(committed.value))
  /** The open panel holds a choice that Enter can confirm; an end that was typed alone only waits for the other one. */
  const chosen = () => isOpen.value && times(pending.value) !== times(committed.value) && (missing(pending.value) < 0 || times(pending.value) !== times(typed.value ?? [null, null]))
  /** Before the panel closes on Tab: keep what was typed or chosen. The focus may only be going to the other field. */
  function keep() {
    if (chosen()) typed.value = [...pending.value]
    for (const i of ENDS) if (changedText(i)) readText(i, true)
  }
  /** A form asks for the value, or the person leaves the control, also by a press on the empty page: what the fields show counts, also the pair of the open panel. */
  function submit() {
    keep()
    settle()
  }
  /** Before a choice in the panel for end `i`: it replaces the text of that field, and the text of the other one is read. */
  function choose(i: End) {
    const other = i === 0 ? 1 : 0
    if (changedText(other)) readText(other, true)
    refused.value[i] = false
    problem.value[i] = ''
    // The choice can be the date that the panel had already.
    void nextTick(refresh)
  }
  /** Before OK: reads what was typed since the last choice. False when it is refused. */
  function ready() {
    for (const i of ENDS) if (changedText(i)) readText(i, true)
    return !refused.value.some(Boolean)
  }
  function blur(event: FocusEvent, i: End) {
    if (leavesWindow(event.target)) return
    if (!inputs.value.includes(event.relatedTarget as HTMLInputElement)) settle()
    else if (changedText(i)) readText(i, true)
  }
  return { texts, typed, problem, refused, shown, changedText, unread, chosen, ahead, accept, cancel, readText, submit, keep, missing, take, choose, ready, blur }
}
