import type { FormRule, NamePath, NameSegment, RuleResult } from '@ispa-tech/element-core'
import { inject, type ComputedRef, type InjectionKey } from 'vue'
import type { FormFieldContext } from './form-field'

/** ant-design's grid column for a label or a control: `span` and `offset` out of 24, plus a class and a style. */
export type FormCol = { span?: number | string; offset?: number | string; class?: unknown; style?: Record<string, string> | string }

export type FormLayout = 'horizontal' | 'vertical' | 'inline'
/** Space under a label in the vertical layout: 8px (ant-design), 4px, or none. */
export type LabelSpacing = 'default' | 'tight' | 'none'

/** What an `i-form-item` gives its form, keyed by the item. */
export type FormFieldEntry = {
  name: () => NameSegment[]
  /** Element id of the control (the label's `for`). */
  id: () => string | undefined
  hasRules: () => boolean
  /** Run the item's rules; no trigger runs them all. Updates what the item shows. */
  validate: (trigger?: string) => Promise<RuleResult & { name: NameSegment[] }>
  reset: () => void
  clear: () => void
  /** The item's root, to focus or scroll to the control. */
  el: () => HTMLElement | undefined
}

export type FormContext = {
  model: ComputedRef<Record<string, unknown> | undefined>
  rules: ComputedRef<Record<string, FormRule | FormRule[]> | undefined>
  name: ComputedRef<string | undefined>
  layout: ComputedRef<FormLayout>
  labelCol: ComputedRef<FormCol | undefined>
  wrapperCol: ComputedRef<FormCol | undefined>
  labelAlign: ComputedRef<'left' | 'right'>
  labelSpacing: ComputedRef<LabelSpacing>
  colon: ComputedRef<boolean>
  validateTrigger: ComputedRef<string | string[] | undefined>
  register: (key: symbol, entry: FormFieldEntry) => void
  unregister: (key: symbol) => void
}

export type ErrorField = { name: NameSegment[]; errors: string[]; warnings: string[] }
/** What a failed validation rejects with, as ant-design: the values, the fields in error, and whether it is stale. */
export type ValidateErrorInfo = { values: Record<string, unknown>; errorFields: ErrorField[]; outOfDate: boolean }

export const FORM: InjectionKey<FormContext> = Symbol('ispa-form')
/** The form item around a control. `null` is provided where a control must not link to an outer item. */
export const FORM_ITEM: InjectionKey<FormFieldContext | null> = Symbol('ispa-form-item')

export const useFormContext = () => inject(FORM, null)

export type { FormRule, NamePath }
