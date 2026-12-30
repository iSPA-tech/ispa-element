import { computed, inject, nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { FORM_ITEM, heldTexts } from '../form-context'

/**
 * Keeps the old value of a picker from being sent while its field holds text that is not the value. The model keeps the old value, so whoever
 * sends has to be told. In a named item of an `IForm` the form asks: it refuses the submit and `validate()`. Anywhere else the inputs carry the
 * reason as their custom validity, which stops the browser, and a submit that left no field first is stopped here.
 */
export function useHeldText(options: {
  inputs: () => Array<HTMLInputElement | null | undefined>
  /** Why the text of each input was refused; empty when it was not. */
  problems: () => string[]
  /** Reads text that was not read yet, as leaving the field does. */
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
  const asked = () => item?.asked() === true
  const key = Symbol()
  const focus = () => {
    const list = inputs()
    const at = problems.value.findIndex(Boolean)
    ;(list[at]?.disabled ? list.find((el) => el && !el.disabled) : list[at])?.focus()
  }
  item?.add(key, { message: () => message.value, settle, cancel, hush, focus })

  // At once: the submit can follow in the same task as the blur that refused the text.
  watch(() => [asked(), ...problems.value], () => inputs().forEach((el, i) => el?.setCustomValidity(asked() ? '' : (problems.value[i] ?? ''))), { flush: 'sync' })
  watch(message, options.report, { flush: 'sync' })

  function onSubmit(event: SubmitEvent) {
    if (asked()) return
    settle()
    // `formnovalidate` on the button that was pressed: the page wants the form as it is.
    if (!message.value || (event.submitter as HTMLButtonElement | null)?.formNoValidate) return
    event.preventDefault()
    event.stopImmediatePropagation()
    focus()
  }
  // The browser empties the inputs of its form after this event, and the value is still there.
  const onReset = () => setTimeout(() => {
    cancel()
    void nextTick(() => inputs().forEach((el, i) => el && (el.value = options.texts()[i]!)))
  })
  let form: HTMLFormElement | null | undefined
  onMounted(() => {
    form = inputs()[0]?.form
    form?.addEventListener('submit', onSubmit, true)
    form?.addEventListener('reset', onReset)
  })
  onBeforeUnmount(() => {
    item?.remove(key)
    form?.removeEventListener('submit', onSubmit, true)
    form?.removeEventListener('reset', onReset)
    if (message.value) options.report('')
  })
}
