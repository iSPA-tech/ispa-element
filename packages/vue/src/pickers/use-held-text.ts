import { focusRefused, holdSubmit, markRefused, type HeldText as CoreHeldText } from '@ispa-tech/element-core'
import { computed, inject, nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { FORM, FORM_ITEM, heldTexts, type HeldText } from '../form-context'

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
  let leave: (() => void) | undefined
  const member: HeldText & CoreHeldText & { asked: () => boolean } = {
    message: () => message.value,
    typing: () => !options.off() && options.unread(),
    settle, cancel, hush, asked,
    focus: () => focusRefused(inputs(), problems.value),
    report: options.report,
    // Its hidden inputs have the new value with the next render.
    rendered: () => nextTick(),
  }
  item?.add(key, member)
  // `validate()` asks the pickers whose text stops the submit of the form.
  around?.loose?.set(key, { ...member, in: (root) => !asked() && !!root && form === root })

  // At once: the submit can follow in the same task as the blur that refused the text.
  watch(() => [asked(), ...problems.value], () => markRefused(inputs(), asked() ? [] : problems.value), { flush: 'sync' })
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
    leave = holdSubmit(form, member)
    form.addEventListener('reset', onReset)
  })
  onBeforeUnmount(() => {
    item?.remove(key)
    around?.loose?.delete(key)
    leave?.()
    form?.removeEventListener('reset', onReset)
    if (message.value) options.report('')
  })
}
