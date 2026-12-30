'use client'

/*
 * What it does: A native checkbox with a look, alone or in a group that shares one name.
 * Needs: from @ispa-tech/element-css: checkbox.css, checkbox-group.css for the group, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/checkbox
 */
import { bemClasses, checkboxGroupRecipe, checkboxRecipe } from '@ispa-tech/element-core'
import { forwardRef, useRef, type CSSProperties, type FieldsetHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { cx } from '../cx'
import { FieldContext, useBrowserLayoutEffect, useField, useForwarded, useGroupField, useRestoredBoxes } from '../field'

/** `className` and `style` go to the label; `ref` and every other attribute to the native checkbox. */
export interface ICheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'className' | 'style'> {
  /** Some, not all, of what the box stands for is chosen: it shows a bar and is announced as mixed. */
  indeterminate?: boolean
  /** The text beside the box. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export const ICheckbox = forwardRef(function ICheckbox({ indeterminate = false, children, className, style, ...rest }: ICheckboxProps, ref: Ref<HTMLInputElement>) {
  const { aria } = useField(rest)
  const [input, setInput] = useForwarded(ref)
  const { root, parts } = bemClasses(checkboxRecipe)
  // A property of the element, not an attribute; a press on the box takes it away.
  useBrowserLayoutEffect(() => void (input.current!.indeterminate = indeterminate))
  useRestoredBoxes(input, () => rest.checked)
  return (
    <label className={cx(root, className)} style={style}>
      <span className={parts.box}>
        <input {...rest} {...aria} ref={setInput} type="checkbox" className={parts.input} aria-checked={indeterminate ? 'mixed' : undefined} />
        <svg className={parts.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className={parts['tick-path']} d="M4 8.5l2.5 2.5L12 5.5" />
        </svg>
        <svg className={parts.bar} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4.5 8h7" />
        </svg>
      </span>
      {children !== undefined && (
        <span className={parts.label} data-part="label">
          {children}
        </span>
      )}
    </label>
  )
})

export interface ICheckboxOption<V extends string | number = string | number> {
  value: V
  label?: ReactNode
  disabled?: boolean
}

export interface ICheckboxGroupProps<V extends string | number = string> extends Omit<FieldsetHTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'name' | 'disabled' | 'form'> {
  options: Array<ICheckboxOption<V>>
  value?: V[]
  defaultValue?: V[]
  /** The chosen values, in the order they were chosen. */
  onChange?: (value: V[]) => void
  name?: string
  disabled?: boolean
}

export function ICheckboxGroup<V extends string | number = string>({ options, value, defaultValue, onChange, name, disabled, className, ...rest }: ICheckboxGroupProps<V>) {
  const field = useGroupField(rest)
  const box = useRef<HTMLDivElement>(null)
  const order = useRef<V[]>(defaultValue ?? [])
  const { root } = bemClasses(checkboxGroupRecipe)

  function change(option: ICheckboxOption<V>, on: boolean) {
    const inputs = [...box.current!.querySelectorAll<HTMLInputElement>('input')]
    // Without a `value` the boxes say what is chosen, which also holds after a form reset.
    const before = value ?? order.current.filter((own) => own === option.value || inputs[options.findIndex((o) => o.value === own)]?.checked)
    const next = on ? (before.includes(option.value) ? before : [...before, option.value]) : before.filter((own) => own !== option.value)
    order.current = next
    onChange?.(next)
  }

  return (
    <div role="group" {...rest} {...field.aria} ref={box} className={cx(root, className)}>
      <FieldContext.Provider value={null}>
        {options.map((option) => (
          <ICheckbox
            key={option.value}
            name={name}
            value={option.value}
            disabled={disabled || option.disabled}
            aria-invalid={field.invalid}
            {...(value ? { checked: value.includes(option.value) } : { defaultChecked: defaultValue?.includes(option.value) })}
            onChange={(event) => change(option, event.target.checked)}
          >
            {option.label ?? String(option.value)}
          </ICheckbox>
        ))}
      </FieldContext.Provider>
    </div>
  )
}
