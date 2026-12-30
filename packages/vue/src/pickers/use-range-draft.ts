import { computed, nextTick, ref, watch, type Ref } from 'vue'

export type Pair = [Date | null, Date | null]
type End = 0 | 1

const times = (pair: Pair) => pair.map((d) => d?.getTime()).join()
const ENDS = [0, 1] as const

/**
 * The draft of a two-field picker. `pending` is what the open panel works on; `typed` is a draft that stays in the fields after
 * the panel closed. Escape drops both; a press outside drops what was only chosen in the panel. A complete draft is committed when the focus
 * leaves the control. Text that was refused, and an end that is missing, wait in their fields: the value does not change, and `problem` says why.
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
  parse: (raw: string) => Date | string
  /** What a field says when only the other one has a date. */
  incomplete: () => string
  allowClear: () => boolean
  /** A typed end that is out of order with the old value of the other end. */
  awaits: (pair: Pair, end: End) => boolean
  commit: (pair: Pair | null) => void
  /** A pair chosen in the panel waits for OK. */
  confirmable: () => boolean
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
  watch(() => times(committed.value), forget)
  // The fields show the pair being chosen while the panel is open, and the value (or the draft that was left) otherwise.
  const shown = computed<Pair>(() => (isOpen.value ? pending.value : (typed.value ?? committed.value)))
  const refresh = () => (texts.value = ENDS.map((i) => (refused.value[i] ? texts.value[i] : show(shown.value[i]))) as [string, string])
  watch([shown, options.formatting], refresh, { immediate: true })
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
  /** Reads the text of one field. With `hold` the pair stays a draft. */
  function readText(i: End, hold = false) {
    const raw = texts.value[i].trim()
    const other = i === 0 ? 1 : 0
    if (!raw && options.allowClear() && !texts.value[other].trim()) return committed.value.some(Boolean) ? options.commit(null) : cancel()
    const date = raw ? options.parse(raw) : null
    if (typeof date === 'string') {
      problem.value[i] = date
      refused.value[i] = true
      return
    }
    refused.value[i] = false
    problem.value = ENDS.map((end) => (refused.value[end] ? problem.value[end] : '')) as [string, string]
    // Emptying one field brings its date back.
    if (date) {
      const next: Pair = [...shown.value]
      next[i] = date
      if (times(next) === times(committed.value)) {
        typed.value = null
        pending.value = next
      } else if (next[0] && next[1] && !hold && !refused.value[other] && !options.awaits(next, i)) return options.commit(next)
      else typed.value = pending.value = next
    }
    void nextTick(refresh)
  }
  /** The focus leaves the control, or a form asks for the value: everything is read, and a complete draft becomes the value. */
  function settle() {
    for (const i of ENDS) if (changedText(i)) readText(i, true)
    const draft = typed.value
    if (!draft || refused.value.some(Boolean)) return
    const missing = draft.indexOf(null)
    if (missing >= 0) problem.value[missing as End] = options.incomplete()
    else if (times(draft) !== times(committed.value)) options.commit(draft)
  }
  /** Before the panel closes on Tab: keep what was typed or chosen. The focus may only be going to the other field. */
  function keep() {
    for (const i of ENDS) if (changedText(i)) readText(i, true)
    const [from, to] = pending.value
    if (isOpen.value && options.confirmable() && from && to && !refused.value.some(Boolean) && times(pending.value) !== times(committed.value)) typed.value = [from, to]
  }
  const unread = () => !!typed.value || ENDS.some(changedText)
  /** A press outside: typed text is read, as when the field is left, and what was only chosen in the panel is dropped. */
  const pressOutside = () => (unread() ? settle() : cancel())
  /** Before a choice in the panel for end `i`: it replaces the text of that field, and the text of the other one is read. */
  function choose(i: End) {
    const other = i === 0 ? 1 : 0
    if (changedText(other)) readText(other, true)
    refused.value[i] = false
    problem.value[i] = ''
  }
  /** Before OK: reads what was typed since the last choice. False when it is refused. */
  function ready() {
    for (const i of ENDS) if (changedText(i)) readText(i, true)
    return !refused.value.some(Boolean)
  }
  function blur(event: FocusEvent, i: End) {
    if (!inputs.value.includes(event.relatedTarget as HTMLInputElement)) settle()
    else if (changedText(i)) readText(i, true)
  }
  return { texts, typed, problem, refused, shown, changedText, unread, accept, cancel, readText, settle, keep, pressOutside, choose, ready, blur }
}
