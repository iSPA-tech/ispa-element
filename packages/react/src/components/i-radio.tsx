'use client'

/*
 * What it does: A native radio with a look, alone or in a group that shares one name, as dots or as cards.
 * Needs: from @ispa-tech/element-css: radio.css, radio-group.css for the group, radio-card.css for cards, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/radio-group
 */
import { bemClasses, radioCardRecipe, radioGroupRecipe, radioRecipe } from '@ispa-tech/element-core'
import { forwardRef, useId, type CSSProperties, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { cx } from '../cx'
import { useField, useForwarded, useGroupField, useRestoredBoxes } from '../field'

/** `className` and `style` go to the label; `ref` and every other attribute to the native radio. */
export interface IRadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'className' | 'style'> {
  /** The text beside the dot. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export const IRadio = forwardRef(function IRadio({ children, className, style, ...rest }: IRadioProps, ref: Ref<HTMLInputElement>) {
  const { aria } = useField(rest)
  const { root, parts } = bemClasses(radioRecipe)
  // `aria-required` belongs to the group, not to one radio.
  const { 'aria-required': _, ...own } = aria
  const [input, setInput] = useForwarded(ref)
  useRestoredBoxes(input, () => rest.checked)
  return (
    <label className={cx(root, className)} style={style}>
      <input {...rest} {...own} ref={setInput} type="radio" className={parts.input} />
      {children !== undefined && (
        <span className={parts.label} data-part="label">
          {children}
        </span>
      )}
    </label>
  )
})

export interface IRadioOption<V extends string | number = string | number> {
  value: V
  label?: ReactNode
  disabled?: boolean
  /** Cards only: a second line, and a text at the end. */
  description?: ReactNode
  extra?: ReactNode
}

export interface IRadioGroupProps<V extends string | number = string> extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: Array<IRadioOption<V>>
  value?: V | null
  defaultValue?: V
  onChange?: (value: V) => void
  /** The name the radios share. One is made up when the page gives none. */
  name?: string
  disabled?: boolean
  layout?: 'row' | 'column'
  look?: 'default' | 'card'
  /** Cards: columns from 640px up. */
  cols?: number
}

export function IRadioGroup<V extends string | number = string>({
  options, value, defaultValue, onChange, name, disabled, layout = 'row', look, cols = 1, className, style, ...rest
}: IRadioGroupProps<V>) {
  const field = useGroupField(rest)
  const generated = useId()
  const cards = look === 'card'
  const inputName = name || `ispa-radio-${generated}`
  const [box, setBox] = useForwarded((rest as { ref?: Ref<HTMLDivElement> }).ref ?? null)
  // A label, a description or an `extra` can hold controls of the page.
  useRestoredBoxes(box, (input) => {
    const own = value === undefined || input.type !== 'radio' || input.name !== inputName ? undefined : options.find((option) => String(option.value) === input.value)
    return own && own.value === value
  })
  const { root } = bemClasses(radioGroupRecipe, { layout: cards ? 'cards' : layout })
  const card = bemClasses(radioCardRecipe)
  const dot = bemClasses(radioRecipe)
  return (
    <div
      role="radiogroup"
      aria-invalid={field.invalid}
      aria-required={field.required}
      {...rest}
      {...field.aria}
      ref={setBox}
      className={cx(root, className)}
      style={cards ? ({ '--cols': cols, ...style } as CSSProperties) : style}
    >
      {options.map((option) => {
        const input = (classes: string | undefined) => (
          <input
            type="radio"
            className={classes}
            name={inputName}
            value={option.value}
            disabled={disabled || option.disabled}
            {...(value === undefined ? { defaultChecked: option.value === defaultValue } : { checked: option.value === value })}
            onChange={() => onChange?.(option.value)}
          />
        )
        const label = option.label ?? String(option.value)
        return cards ? (
          <label key={option.value} className={card.root} data-part="card">
            {input(card.parts.input)}
            <span className={card.parts.text}>
              <span className={card.parts.label} data-part="label">
                {label}
              </span>
              {option.description && (
                <span className={card.parts.description} data-part="description">
                  {option.description}
                </span>
              )}
            </span>
            {option.extra && (
              <span className={card.parts.extra} data-part="extra">
                {option.extra}
              </span>
            )}
          </label>
        ) : (
          <label key={option.value} className={dot.root}>
            {input(dot.parts.input)}
            <span className={dot.parts.label} data-part="label">
              {label}
            </span>
          </label>
        )
      })}
    </div>
  )
}
