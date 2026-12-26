import { computed, ref, watch, type Ref } from 'vue'

export type Pair = [Date | null, Date | null]

const times = (pair: Pair) => pair.map((d) => d?.getTime()).join()

/**
 * The draft of a two-field picker. `pending` is what the open panel works on; `typed` is a draft that stays in the fields after
 * the panel closed. Escape and a press outside drop both. A complete draft is committed when the focus leaves the control.
 */
export function useRangeDraft(options: {
  committed: Readonly<Ref<Pair>>
  isOpen: Ref<boolean>
  pending: Ref<Pair>
  inputs: Ref<HTMLInputElement[]>
  show: (d: Date | null) => string
  /** Everything else that changes the text of a date: the format and the locale. */
  formatting: () => unknown
  /** Read the text of one field. With `hold` the pair stays a draft. */
  readText: (i: 0 | 1, hold: boolean) => void
  commit: (pair: Pair) => void
  /** A pair chosen in the panel waits for OK. */
  confirmable: () => boolean
}) {
  const { committed, isOpen, pending, inputs, show } = options
  const texts = ref<[string, string]>(['', ''])
  // One end typed while the other is still missing, or a pair that is not committed: it stays in its fields.
  const typed = ref<Pair | null>(null)
  // Typed text that was not taken stays in its field, with the reason, until it is edited or the value changes.
  const problem = ref<[string, string]>(['', ''])
  watch(() => times(committed.value), () => {
    typed.value = null
    problem.value = ['', '']
  })
  // The fields show the pair being chosen while the panel is open, and the value (or the draft that was left) otherwise.
  const shown = computed<Pair>(() => (isOpen.value ? pending.value : (typed.value ?? committed.value)))
  watch([shown, options.formatting], () => (texts.value = [0, 1].map((i) => (problem.value[i] ? texts.value[i]! : show(shown.value[i]!))) as [string, string]), { immediate: true })
  const changedText = (i: 0 | 1) => texts.value[i].trim() !== show(shown.value[i])

  function cancel() {
    typed.value = null
    problem.value = ['', '']
    pending.value = [...committed.value]
    // At once: the blur that follows a press outside must not find the typed text.
    texts.value = [show(committed.value[0]), show(committed.value[1])]
  }
  /** Before the panel closes on Tab: keep what was typed or chosen. The focus may only be going to the other field. */
  function keep() {
    for (const i of [0, 1] as const) if (changedText(i)) options.readText(i, true)
    const [from, to] = pending.value
    if (isOpen.value && options.confirmable() && from && to && times(pending.value) !== times(committed.value)) typed.value = [from, to]
  }
  function blur(event: FocusEvent, i: 0 | 1) {
    const within = inputs.value.includes(event.relatedTarget as HTMLInputElement)
    if (changedText(i)) options.readText(i, within)
    const draft = typed.value
    if (!within && draft?.[0] && draft[1] && times(draft) !== times(committed.value)) options.commit(draft)
  }
  return { texts, typed, problem, shown, changedText, cancel, keep, blur }
}
