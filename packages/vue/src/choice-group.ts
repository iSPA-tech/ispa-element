import type { InjectionKey } from 'vue'

export type ChoiceValue = string | number | boolean
/** An option of a checkbox or radio group: a bare value is its own label. */
export type ChoiceOption = ChoiceValue | { label?: string; value: ChoiceValue; disabled?: boolean; description?: string; extra?: string }

export const normalizeOption = (option: ChoiceOption) =>
  typeof option === 'object' && option !== null
    ? { label: option.label ?? String(option.value), value: option.value, disabled: option.disabled === true, description: option.description ?? '', extra: option.extra ?? '' }
    : { label: String(option), value: option, disabled: false, description: '', extra: '' }

/** What a checkbox group gives the checkboxes inside it. */
export type CheckboxGroupContext = {
  has(value: ChoiceValue): boolean
  toggle(value: ChoiceValue, checked: boolean): void
  disabled(): boolean
  name(): string | undefined
  /** `default` or `chip`. */
  look(): string
  /** True for an unchecked box once the group's `max` is reached. */
  locked(value: ChoiceValue): boolean
}
export const CHECKBOX_GROUP: InjectionKey<CheckboxGroupContext> = Symbol('ISPA_CHECKBOX_GROUP')

/** What a radio group gives the radios and radio buttons inside it. */
export type RadioGroupContext = {
  value(): ChoiceValue | null
  select(value: ChoiceValue, event: Event): void
  disabled(): boolean
  /** The group's form item shows an error. */
  invalid(): boolean
  name(): string
  size(): string
  solid(): boolean
}
export const RADIO_GROUP: InjectionKey<RadioGroupContext> = Symbol('ISPA_RADIO_GROUP')
