import { useIspaConfig } from './config'

/**
 * What a form item needs from a control inside it, and what it tells the control. The shape is the one
 * ant-design-vue's `Form.useInjectFormItemContext()` returns, so an application passes that function as the
 * plugin option `formField` and its `<a-form-item>` rules keep validating element inputs on change and on blur.
 * This package does not import ant-design-vue.
 */
export type FormFieldContext = {
  /** The value changed: the form item runs its `change` rules. */
  onFieldChange(): void
  /** The control lost the focus: the form item runs its `blur` rules. */
  onFieldBlur(): void
  /** The id the form item's label points at. A ref-like value or a plain string. */
  id?: { value: string | undefined } | string
  /** The validation state the form item shows: `error`, `warning`, `success`, `validating` or empty. */
  status?: { value: string | undefined } | string
}

export type FormField = {
  onFieldChange(): void
  onFieldBlur(): void
  id(): string | undefined
  status(): string
}

const read = (value: FormFieldContext['id']): string | undefined => (typeof value === 'object' && value !== null ? value.value : value)

/**
 * The form item around the calling control, from the plugin option `formField`. Call it in `setup`: the option
 * usually injects. Without the option, or outside a form item, every method does nothing.
 */
export function useFormField(): FormField {
  const context = useIspaConfig().formField()
  return {
    onFieldChange: () => context?.onFieldChange(),
    onFieldBlur: () => context?.onFieldBlur(),
    id: () => read(context?.id),
    status: () => read(context?.status) ?? '',
  }
}
