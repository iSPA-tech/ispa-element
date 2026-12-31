import type { FormRule, HeldText as CoreHeldText, NamePath, NameSegment, RuleResult } from '@ispa-tech/element-core'
import { inject, type ComputedRef, type InjectionKey } from 'vue'
import type { FormFieldContext } from './form-field'

/** The grid column for a label or a control: `span` and `offset` out of 24, plus a class and a style. */
export type FormCol = { span?: number | string; offset?: number | string; class?: unknown; style?: Record<string, string> | string }

export type FormLayout = 'horizontal' | 'vertical' | 'inline'
/** Space under a label in the vertical layout: 8px, 4px, or none. */
export type LabelSpacing = 'default' | 'tight' | 'none'

/**
 * What a submit does around each function of a rule: `before` just before it, and `after` just after it, when what it left waiting is in the
 * promise queue.
 */
export type RuleCalls = { before: () => void; after: () => void }

/** What an `i-form-item` gives its form, keyed by the item. */
export type FormFieldEntry = {
  name: () => NameSegment[]
  /** Element id of the control (the label's `for`). */
  id: () => string | undefined
  hasRules: () => boolean
  required: () => boolean
  /** Run the item's rules; no trigger runs them all. Checks `value`, or what the model holds. Updates what the item shows. */
  validate: (trigger?: string, value?: unknown, submit?: RuleCalls) => Promise<RuleResult & { name: NameSegment[] }>
  reset: () => void
  clear: () => void
  /** Ends a check that has not answered: its result is not shown, nor that it runs. */
  cancel?: () => void
  /** Why text that was typed into a control of the item is not its value; empty when there is none. The model still holds the value before it. */
  heldText?: () => string
  /** Reads the text that is still being typed, before the value is checked. `leaveFocused`: not in the input that has the focus, because the next key follows. */
  settle?: (leaveFocused?: boolean) => void
  /** `settle(true)` left text in the focused input, and it stands for another value than the one the model holds. */
  unfinished?: () => boolean
  /** Focuses the input that holds refused text. False when there is none. */
  focusHeld?: () => boolean
  /** A control of the item holds text that is not its value: somebody types it, or it was refused. */
  typing?: () => boolean
  /** What the item shows as its error now (empty when it passes). Read in a computed, it re-runs when the errors change. */
  errors: () => string[]
  /** The same as the item draws it: while something is pressed it stays as it was. */
  shown: () => string[]
  /** The name path joined with `-`. A string, so a page that writes the name as an array literal does not make a reader of it update on every render. */
  path: () => string
  /** The text of the item's label, or its name when it has none. */
  label: () => string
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
  disabled: ComputedRef<boolean>
  /** What `setFieldErrors` gave to this field. */
  serverErrors?: (entry: FormFieldEntry) => string[] | undefined
  /** A control reports an edit. A form whose model is not reactive sees it by this only. */
  fieldChanged?: () => void
  /** The controls that can hold refused text and that no named item answers for. `in`: it belongs to this form element now. */
  loose?: Map<symbol, HeldText & { in: (root: HTMLElement | undefined) => boolean }>
  register: (key: symbol, entry: FormFieldEntry) => void
  unregister: (key: symbol) => void
}

export type ErrorField = { name: NameSegment[]; errors: string[]; warnings: string[] }
/** What a failed validation rejects with: the values, the fields in error, and whether it is stale. */
export type ValidateErrorInfo = {
  values: Record<string, unknown>
  errorFields: ErrorField[]
  outOfDate: boolean
  /**
   * @internal Not part of the public API: unstable, and may change or go without a release note. Only there when a submit ran out of the
   * internal `submitTimeout`; `errorFields` then holds what was refused so far and can be empty.
   */
  reason?: 'timeout'
}

/** Messages by field name; a nested name is written `'address.city'`, a row of a list `'rows.0.title'`. The `errors` of a Laravel 422 answer has this shape. */
export type FieldErrors = Record<string, string | string[]>
/** What `setFieldErrors` did not show. `unknown`: no field has the name, or had it when the values were sent. `stale`: the field was edited or is gone, it is in another row or record, the form was submitted again or reset since, or the values are not those of `finish`. */
export type FieldErrorsResult = { unknown: Record<string, string[]>; stale: Record<string, string[]> }
/** An error that a field shows. `rule`: a rule found it. `server`: `setFieldErrors` gave it. */
export type ShownFieldError = { name: NameSegment[]; errors: string[]; source: 'rule' | 'server' }

/**
 * @internal Not part of the public API: unstable, and may change or go without a release note. Why a submit ended without `finish` although
 * no rule refused it: a newer submit replaced it, its values or its rules never settled, its time was up, a value could
 * not be read, or a reset, an unmount or a missing model ended it.
 */
export type SubmitEndCause = 'superseded' | 'validation_limit' | 'timeout' | 'error' | 'cancelled'

export const FORM: InjectionKey<FormContext> = Symbol('ispa-form')
/** The form item around a control. `null` is provided where a control must not link to an outer item. */
export const FORM_ITEM: InjectionKey<FormFieldContext | null> = Symbol('ispa-form-item')

/**
 * A form item outside a form: it gives its id to one control and not to all of them, and knows how many there are, so its label never
 * names the wrong one. Kept beside the context and not in it, because the context is public.
 */
export type LoneItem = {
  /** The id for the control. Only the first one gets it. */
  idFor: (control: symbol) => string | undefined
  /** A control that asked for the id is on the page; `ownId` reads the id the page gave it. */
  add: (control: symbol, ownId: () => string | undefined) => void
  remove: (control: symbol) => void
}
export const loneItems = new WeakMap<FormFieldContext, LoneItem>()

/** Text in a control that is not its value, because the control could not accept it: a date that does not exist. `focus` says whether the control took it, `typing` whether there is text that is not the value. See `useHeldText`. */
export type HeldText = Omit<CoreHeldText, 'settle' | 'report'> & { settle: (leaveFocused?: boolean) => void; cancel: () => void; hush: () => void; /** `settle(true)` left text that stands for another value. */ unfinished?: () => boolean }
/**
 * Where a control tells its form item of such text. `asked`: the form asks the item before it hands a value over; otherwise the control has to
 * stop the submit itself. Kept beside the context, because the context is public.
 */
export const heldTexts = new WeakMap<FormFieldContext, { asked: () => boolean; add: (control: symbol, held: HeldText) => void; remove: (control: symbol) => void }>()

export const useFormContext = () => inject(FORM, null)

export type { FormRule, NamePath }

// The plain field ids that mounted form items hold, each with the item that holds it.
const fieldIds = new Map<string, symbol>()

/** Takes `id` for `owner`. False when another mounted form item already holds it. */
export function claimFieldId(id: string, owner: symbol): boolean {
  const holder = fieldIds.get(id)
  if (holder && holder !== owner) return false
  fieldIds.set(id, owner)
  return true
}

/** Gives `id` back, if `owner` holds it. */
export function releaseFieldId(id: string, owner: symbol): void {
  if (fieldIds.get(id) === owner) fieldIds.delete(id)
}
