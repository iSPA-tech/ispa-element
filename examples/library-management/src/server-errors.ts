import type { FieldErrorsResult } from '@ispa-tech/element-vue'
import { FieldError } from './data/api'

type FormWithErrors = { setFieldErrors: (errors: Record<string, string>, values?: Record<string, unknown>) => FieldErrorsResult }

/**
 * Hands what the server refused to the form, which shows each message at its field, goes to the first one and drops a
 * message when its value changes. `values` is the object of `finish` itself: the form knows by it which submit is answered.
 * Returns what no field shows, for the alert above the form.
 */
export function showRefusal(form: FormWithErrors | undefined, error: unknown, values: Record<string, unknown>): string {
  if (!(error instanceof FieldError)) return (error as Error).message
  const result = form?.setFieldErrors(error.fields, values)
  const late = !result || Object.keys(result.stale).length > 0
  return [...(late ? ['The values changed while they were saved. Save again.'] : []), ...Object.values(result?.unknown ?? {}).flat()].join(' ')
}
