import { nextTick, ref, watch } from 'vue'
import { FieldError } from './data/api'

/**
 * What the server refused, shown at its field. This is the only place that knows how: the released form has no call
 * for it, so the text goes in through `help` and `validate-status` of each item (`v-bind="field('email')"`).
 * When `IForm` has `setFieldErrors`, `take` calls that, and `field` and the watchers go away.
 */
export function useServerErrors<K extends string>(form: string, model: Partial<Record<K, unknown>>, keys: readonly K[], root: () => HTMLElement | undefined) {
  const refused = ref<Partial<Record<string, string>>>({})
  // What was said about a value goes away when the value changes.
  for (const key of keys) watch(() => model[key], () => delete refused.value[key])

  /** The props of one item. `local` is a refusal the page already knows about. */
  const field = (key: K, local?: string | null) => {
    const help = refused.value[key] ?? local ?? undefined
    return { help, validateStatus: help ? ('error' as const) : undefined }
  }
  /** Shows the refusal and goes to the first refused field. False when the error is of another kind. */
  async function take(error: unknown) {
    if (!(error instanceof FieldError)) return false
    refused.value = { ...error.fields }
    await nextTick()
    const first = keys.find((key) => refused.value[key])
    root()?.querySelector<HTMLElement>(`#${form}_${first}`)?.focus()
    return true
  }
  return { field, take, clear: () => void (refused.value = {}) }
}
