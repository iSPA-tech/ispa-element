import { cloneValue, getValue, toNamePath, validateValue, type FormRule, type NameSegment } from '@ispa-tech/element-core'
import { toValue, type MaybeRefOrGetter } from 'vue'
import type { ValidateErrorInfo } from './form-context'

type Model = Record<string, unknown>

/**
 * ant-design's `Form.useForm(model, rules)` for a model kept outside an `i-form`: `resetFields` puts back the values
 * the model had when this was called, and `validate` runs the rules on the model. Admin pages use it to reset a
 * form state object. Exported as `Form.useForm` so `import { Form } from` moves without other edits.
 */
export function useForm(model: MaybeRefOrGetter<Model>, rules?: MaybeRefOrGetter<Record<string, FormRule | FormRule[]> | undefined>) {
  const initial = cloneValue({ ...toValue(model) })

  /** Put back the first values, then any `values` given. */
  function resetFields(values: Model = {}) {
    Object.assign(toValue(model), cloneValue(initial), values)
  }

  /** Nothing is shown outside an `i-form`; kept so pages that call it after a reset keep working. */
  function clearValidate() {}

  async function validate(names?: Array<string | NameSegment[]>): Promise<Model> {
    const current = toValue(model)
    const all = toValue(rules) ?? {}
    const keys = names ? names.map((n) => toNamePath(n as never).join('.')) : Object.keys(all)
    const results = await Promise.all(
      keys.map(async (key) => {
        const path = key.split('.')
        const outcome = await validateValue(getValue(current, path), ([] as FormRule[]).concat(all[key] ?? []), { name: path })
        return { name: path, ...outcome }
      }),
    )
    const values = Object.fromEntries(keys.map((key) => [key, cloneValue(getValue(current, key.split('.')))]))
    const errorFields = results.filter((r) => r.errors.length)
    if (errorFields.length) return Promise.reject({ values, errorFields, outOfDate: false } satisfies ValidateErrorInfo)
    return values
  }

  return { resetFields, clearValidate, validate, validateFields: validate }
}

/** `Form.useForm`, the shape ant-design-vue exports. */
export const Form = { useForm }
