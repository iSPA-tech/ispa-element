import { getCurrentInstance, inject, onBeforeUnmount, onMounted, useAttrs } from 'vue'
import { useIspaConfig } from './config'
import { FORM, FORM_ITEM, loneItems } from './form-context'

/**
 * What a form item needs from a control inside it, and what it tells the control. The shape is the one
 * the 0.x `Form.useInjectFormItemContext()` returns, so an application passes that function as the
 * plugin option `formField` and its own form item rules keep validating element inputs on change and on blur.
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
  /** The id of the item's label, for a control a `<label for>` cannot name. */
  labelId?: { value: string | undefined } | string
  /** The id of the message the item shows now. */
  messageId?: { value: string | undefined } | string
  /** The id of the item's extra line. */
  extraId?: { value: string | undefined } | string
  /** The item is marked required. */
  required?: { value: boolean } | boolean
}

export type FormField = {
  onFieldChange(): void
  onFieldBlur(): void
  id(): string | undefined
  status(): string
  /** The item shows an error: the control sets `aria-invalid`. */
  invalid(): 'true' | undefined
  /** The form around the control is disabled. Native controls need nothing (a fieldset disables them); a widget made of other elements does. */
  disabled(): boolean
  /** `aria-labelledby` of a control no `<label>` can name: the page's own name (`aria-label`, `aria-labelledby`) wins, else the item's label. */
  labelledBy(attrs?: Record<string, unknown>): string | undefined
  /** The item is required: the control sets `aria-required`. */
  required(): 'true' | undefined
  /** `aria-describedby`: what is given (the page's own, a line of the control), then the item's message and extra line. */
  describedBy(...own: unknown[]): string | undefined
  /** For `@focusout` on the root: reports a blur when the focus leaves the whole control. */
  onFocusout(event: FocusEvent): void
}

const read = (value: FormFieldContext['id']): string | undefined => (typeof value === 'object' && value !== null ? value.value : value)

/**
 * The form item around the calling control: the nearest `i-form-item`, or else the plugin option `formField` (a
 * form item of the page). Call it in `setup`: both inject. Outside a form item every method does nothing.
 */
export function useFormField(): FormField {
  const own = inject(FORM_ITEM, undefined)
  const form = inject(FORM, null)
  const config = useIspaConfig()
  const context = own === undefined ? config.formField() : own
  const lone = own ? loneItems.get(own) : undefined
  const control = Symbol()
  // Only a control that asks for the id counts: a radio group or a switch names itself by the id of the label.
  let asked = false
  if (lone && getCurrentInstance()) {
    const attrs = useAttrs()
    onMounted(() => asked && lone.add(control, () => attrs.id as string | undefined))
    onBeforeUnmount(() => lone.remove(control))
  }
  return {
    onFieldChange: () => context?.onFieldChange(),
    onFieldBlur: () => context?.onFieldBlur(),
    id: () => {
      if (!lone) return read(context?.id)
      asked = true
      return lone.idFor(control)
    },
    status: () => read(context?.status) ?? '',
    invalid: () => (read(context?.status) === 'error' ? 'true' : undefined),
    disabled: () => form?.disabled.value === true,
    labelledBy: (attrs = {}) => (attrs['aria-labelledby'] as string | undefined) ?? (attrs['aria-label'] ? undefined : read(context?.labelId)),
    required: () => {
      const value = context?.required
      return (typeof value === 'object' ? value.value : value) ? 'true' : undefined
    },
    describedBy: (...own) => [...own, read(context?.messageId), read(context?.extraId)].filter(Boolean).join(' ') || undefined,
    onFocusout: (event) => {
      if (!(event.currentTarget as Element).contains(event.relatedTarget as Node | null)) context?.onFieldBlur()
    },
  }
}
