'use client'

/*
 * What it does: A set of pills to pick one value or several, such as a category filter, made of native radios or checkboxes.
 * Needs: from @ispa-tech/element-css: chip-group.css, chip-group-item.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/chip-group
 */
import { bemClasses, chipGroupItemRecipe, chipGroupRecipe } from '@ispa-tech/element-core'
import { useId, type ChangeEvent, type FieldsetHTMLAttributes, type Ref } from 'react'
import { cx } from '../cx'
import { useForwarded, useGroupField, useRestoredBoxes } from '../field'

export type IChipValue = string | number
export interface IChipOption {
  value: IChipValue
  label: string
  count?: number
  disabled?: boolean
}

export interface IChipGroupProps extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange' | 'value' | 'name'> {
  /** The chosen value, or the list of chosen values when `multiple`. */
  value?: IChipValue | IChipValue[] | null
  onChange?: (value: IChipValue | IChipValue[]) => void
  options?: IChipOption[]
  /** Checkboxes and a list value instead of radios and one value. */
  multiple?: boolean
  /** The form field name; `name[]` in multiple mode. */
  name?: string
  /** The name of the group. */
  label: string
  /** Keep the label for screen readers only. */
  hideLabel?: boolean
  /** `base` (44px) or `sm` (36px, hit area padded to 44px). */
  size?: string
  /** `false` keeps one row that scrolls sideways. */
  wrap?: boolean
  /** Submit the closest form on every change. */
  autoSubmit?: boolean
}

export function IChipGroup({ value = null, onChange, options = [], multiple = false, name, label, hideLabel, size, wrap = true, autoSubmit, className, ...rest }: IChipGroupProps) {
  // Radios need a shared name to behave as one group, so one is made up when the page gives none.
  const generated = useId()
  const field = useGroupField(rest)
  const inputName = multiple ? (name ? `${name}[]` : undefined) : name || `ispa-chip-${generated}`
  const chosen = Array.isArray(value) ? value : value === null ? [] : [value]
  // Chosen values without a chip, because their option is not loaded yet. They stay in the value, and a native form posts them.
  const others = multiple ? chosen.filter((v) => !options.some((o) => String(o.value) === String(v))) : []
  const isChecked = (own: IChipValue) => chosen.some((v) => String(v) === String(own))
  const look = bemClasses(chipGroupRecipe, { size, rows: wrap ? 'wrap' : 'scroll', 'label-hidden': hideLabel })
  const item = bemClasses(chipGroupItemRecipe, { size })

  const [box, setBox] = useForwarded((rest as { ref?: Ref<HTMLFieldSetElement> }).ref ?? null)
  useRestoredBoxes(box, (input) => isChecked(input.value))

  function change(option: IChipOption, event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    if (option.disabled) return
    // Option order, whatever order the chips were chosen in, after the values without a chip.
    onChange?.(multiple ? [...others, ...options.filter((o) => (o === option ? input.checked : isChecked(o.value))).map((o) => o.value)] : option.value)
    if (autoSubmit) input.closest('form')?.requestSubmit()
  }

  return (
    // The legend names the group, so the label of a form item does not.
    <fieldset {...rest} {...field.aria} ref={setBox} aria-labelledby={rest['aria-labelledby']} className={cx(look.root, className)} data-size={size ?? 'base'} data-wrap={wrap ? 'true' : 'false'}>
      <legend className={look.parts.legend} data-part="legend">
        {label}
      </legend>
      {name && others.map((v) => <input key={String(v)} type="hidden" name={inputName} value={String(v)} />)}
      <div className={look.parts.list} data-part="list">
        {options.map((option) => (
          <label key={String(option.value)} className={item.root} data-part="chip">
            <input
              className={item.parts.input}
              type={multiple ? 'checkbox' : 'radio'}
              name={inputName}
              value={String(option.value)}
              checked={isChecked(option.value)}
              disabled={option.disabled === true}
              aria-invalid={multiple && (rest['aria-invalid'] ?? field.invalid) ? true : undefined}
              onChange={(event) => change(option, event)}
            />
            <span className={item.parts.face} data-part="face">
              <svg className={item.parts.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-part="tick">
                <path d="M3.5 8.5l3 3 6-6.5" />
              </svg>
              <span className={item.parts.label} data-part="label">
                {option.label}
              </span>
              {option.count !== undefined && option.count !== null && (
                <span className={item.parts.count} data-part="count">
                  {`(${option.count})`}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
