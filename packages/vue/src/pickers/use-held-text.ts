import { computed, inject, nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { FORM, FORM_ITEM, heldTexts, type HeldText } from '../form-context'

/** A picker in a form that does not ask it itself. */
type Member = HeldText & { asked: () => boolean; report: (message: string) => void }
type Submitting = { members: Set<Member>; /** The submit that waits for the page to render. */ waits?: { by: HTMLElement | null }; again?: boolean }
const submitting = new WeakMap<HTMLFormElement, Submitting>()

/**
 * All pickers of one form answer a submit together. Text that is still being typed is read first. The page then has the new value, but its hidden
 * inputs get it with the next render, so the submit is stopped and made again after that. The second one reads nothing, so it cannot cause a third.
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
  const members = [...state.members].filter((member) => !member.asked())
  let read: Member[] = []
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
    // One that is not on the page now, as in a step that `KeepAlive` holds back, shows nothing: the page hears the reason again.
    if (!refused.some((member) => member.focus())) refused.forEach((member) => member.report(member.message()))
    return
  }
  if (!read.some((member) => !member.message())) return
  stop()
  state.waits = waits
  void nextTick(() => {
    state.waits = undefined
    const by = waits?.by ?? undefined
    // What the person submitted is not there any more.
    if (!form.isConnected || !read.every((member) => state.members.has(member)) || (by && (by as HTMLButtonElement).form !== form)) return
    state.again = true
    try {
      form.requestSubmit(by)
    } finally {
      state.again = false
    }
  })
}
function join(form: HTMLFormElement, member: Member) {
  const state = submitting.get(form) ?? { members: new Set<Member>() }
  submitting.set(form, state)
  if (!state.members.size) form.addEventListener('submit', onSubmit, true)
  state.members.add(member)
}
function leave(form: HTMLFormElement, member: Member) {
  const members = submitting.get(form)?.members
  members?.delete(member)
  if (!members?.size) form.removeEventListener('submit', onSubmit, true)
}

/**
 * Keeps the old value of a picker from being sent while its field holds text that is not the value. The model keeps the old value, so whoever
 * sends has to be told. In a named item of an `IForm` the form asks: it refuses the submit and `validate()`. Anywhere else the inputs carry the
 * reason as their custom validity, which stops the browser, and a submit that left no field first is stopped here.
 */
export function useHeldText(options: {
  inputs: () => Array<HTMLInputElement | null | undefined>
  /** Why the text of each input was refused; empty when it was not. */
  problems: () => string[]
  /** The field shows something that is not the value: it was not read yet, or it was refused. */
  unread: () => boolean
  /** Reads it, as leaving the field does. */
  settle: () => void
  /** Drops the text and shows the value again. */
  cancel: () => void
  /** Takes the messages away. The text stays, and is refused again when it is read. */
  hush: () => void
  /** What the inputs show. */
  texts: () => string[]
  /** The page disabled the picker itself: its value takes no part. A disabled form is not meant, because forms are disabled while they are saved. */
  off: () => boolean
  report: (message: string) => void
}) {
  const { inputs, settle, cancel, hush } = options
  const problems = computed(() => (options.off() ? [] : options.problems()))
  const message = computed(() => problems.value.find(Boolean) ?? '')
  const context = inject(FORM_ITEM, null)
  const item = context ? heldTexts.get(context) : undefined
  const around = inject(FORM, null)
  const asked = () => item?.asked() === true
  const key = Symbol()
  let form: HTMLFormElement | null | undefined
  const focus = () => {
    const list = inputs()
    const at = problems.value.findIndex(Boolean)
    ;(list[at]?.disabled ? list.find((el) => el && !el.disabled) : list[at])?.focus()
    // A field in a hidden tab does not take it.
    return list.includes(document.activeElement as HTMLInputElement)
  }
  const member: Member = { message: () => message.value, typing: () => !options.off() && options.unread(), settle, cancel, hush, focus, asked, report: options.report }
  item?.add(key, member)
  // `validate()` asks the pickers whose text stops the submit of the form.
  around?.loose?.set(key, { ...member, in: (root) => !asked() && !!root && form === root })

  // At once: the submit can follow in the same task as the blur that refused the text.
  watch(() => [asked(), ...problems.value], () => inputs().forEach((el, i) => el?.setCustomValidity(asked() ? '' : (problems.value[i] ?? ''))), { flush: 'sync' })
  watch(message, options.report, { flush: 'sync' })
  // The value of a disabled picker can be sent, so the field shows it.
  watch(options.off, (off) => off && cancel())

  // The browser empties the inputs of its form after this event, and the value is still there.
  const onReset = () => setTimeout(() => {
    cancel()
    void nextTick(() => inputs().forEach((el, i) => el && (el.value = options.texts()[i]!)))
  })
  onMounted(() => {
    form = inputs()[0]?.form
    if (!form) return
    join(form, member)
    form.addEventListener('reset', onReset)
  })
  onBeforeUnmount(() => {
    item?.remove(key)
    around?.loose?.delete(key)
    if (form) {
      leave(form, member)
      form.removeEventListener('reset', onReset)
    }
    if (message.value) options.report('')
  })
}
