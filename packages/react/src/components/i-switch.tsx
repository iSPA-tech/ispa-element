'use client'

/*
 * What it does: On/off control with a sliding knob, optional state text, and an optional title and description beside it.
 * Needs: @ispa-tech/element-css/switch.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/switch
 */
import { bemClasses, switchRecipe } from '@ispa-tech/element-core'
import { useId, type ButtonHTMLAttributes, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { useField } from '../field'

/** `id`, `tabIndex`, `aria-*`, `onFocus` and `onBlur` go to the switch button; every other attribute goes to the root. */
export interface ISwitchProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  value?: boolean
  onChange?: (value: boolean, event: MouseEvent<HTMLButtonElement>) => void
  /** State text after the switch. With only `textOn`, it shows in both states. */
  textOn?: ReactNode
  textOff?: ReactNode
  /** Heading and help line before the switch. */
  title?: ReactNode
  desc?: ReactNode
  /** `small`, `default` or `big`. */
  size?: string
  disabled?: boolean
  /** A request is running: a ring shows on the knob and the switch cannot be toggled. */
  loading?: boolean
  /** Track tone when on and when off. */
  colorOn?: string
  colorOff?: string
  /** Check or cross on the knob. */
  showIcon?: boolean
  /** A form sends `on` under this name while the switch is on. */
  name?: string
  /** `right` lets the title block take the free space. */
  float?: 'left' | 'right'
}

export function ISwitch({
  value = false, onChange, textOn, textOff, title, desc, size, disabled = false, loading = false, colorOn = 'success', colorOff = 'default', showIcon = false,
  float = 'left', name, id, tabIndex, onFocus, onBlur, className, ...rest
}: ISwitchProps) {
  const auto = useId()
  const field = useField({ ...rest, id, 'aria-describedby': rest['aria-describedby'] ?? (desc ? `${auto}-desc` : undefined) })
  const ids = { control: field.aria.id ?? `${auto}-control`, title: `${auto}-title`, desc: `${auto}-desc`, label: `${auto}-label` }
  const hasText = Boolean(title || desc)
  const label = value ? textOn : textOff || textOn
  const blocked = disabled || loading
  const aria = Object.fromEntries(Object.entries(rest).filter(([name]) => name.startsWith('aria-')))
  const root = Object.fromEntries(Object.entries(rest).filter(([name]) => !name.startsWith('aria-')))
  const { root: rootClass, parts } = bemClasses(switchRecipe, {
    size,
    // An unknown name falls back to success when on, and to the default track when off.
    tone: !value ? colorOff : Object.hasOwn(switchRecipe.variants.tone!, colorOn) ? colorOn : 'success',
    'with-text': hasText,
    alone: !hasText,
    'float-right': float === 'right',
    bare: !label,
    on: value,
    off: !value,
    blocked,
    clickable: !blocked,
  })
  const labelledBy = [title ? ids.title : label && !rest['aria-label'] ? field.labelId : null, label ? ids.label : null].filter(Boolean).join(' ') || undefined
  const control: ButtonHTMLAttributes<HTMLButtonElement> = {
    tabIndex,
    'aria-labelledby': labelledBy,
    ...aria,
    ...field.aria,
    id: ids.control,
    onFocus: onFocus as ButtonHTMLAttributes<HTMLButtonElement>['onFocus'],
    onBlur: onBlur as ButtonHTMLAttributes<HTMLButtonElement>['onBlur'],
  }

  return (
    <div {...root} className={cx(rootClass, className)}>
      {hasText && (
        <span className={parts.text} data-part="text">
          {title && (
            <span id={ids.title} className={parts.title}>
              {title}
            </span>
          )}
          {desc && (
            <span id={ids.desc} className={parts.desc}>
              {desc}
            </span>
          )}
        </span>
      )}
      {/* A native button: Space and Enter toggle it, and `disabled` takes it out of the tab order. */}
      <button
        type="button"
        role="switch"
        className={parts.control}
        aria-checked={value}
        aria-busy={loading || undefined}
        // Loading is not `disabled`: the person who pressed the switch keeps the focus while it saves. The page gets no click of it either.
        aria-disabled={(loading && !disabled) || undefined}
        disabled={disabled}
        {...control}
        onClickCapture={(event) => {
          if (!loading) return
          event.preventDefault()
          event.stopPropagation()
        }}
        onClick={(event) => onChange?.(!value, event)}
      >
        <span className={parts.track} aria-hidden="true" data-part="track" />
        <span className={parts.knob} aria-hidden="true" data-part="knob">
          {loading ? (
            <span className={parts.spinner} aria-hidden="true" data-part="spinner" />
          ) : (
            showIcon && (
              <>
                <span className={parts['icon-off']} aria-hidden="true" data-part="icon">
                  <svg className={parts.glyph} fill="none" viewBox="0 0 12 12">
                    <path d="M4 8l2-2m0 0l2-2M6 6L4 4m2 2l2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className={parts['icon-on']} aria-hidden="true" data-part="icon">
                  <svg className={parts.glyph} fill="currentColor" viewBox="0 0 12 12">
                    <path d="M3.707 5.293a1 1 0 00-1.414 1.414l1.414-1.414zM5 8l-.707.707a1 1 0 001.414 0L5 8zm4.707-3.293a1 1 0 00-1.414-1.414l1.414 1.414zm-7.414 2l2 2 1.414-1.414-2-2-1.414 1.414zm3.414 2l4-4-1.414-1.414-4 4 1.414 1.414z" />
                  </svg>
                </span>
              </>
            )
          )}
        </span>
      </button>
      {/* A real label for the button, so a click on the text toggles the switch. */}
      {label && (
        <label id={ids.label} htmlFor={ids.control} className={parts.label}>
          {label}
        </label>
      )}
      {name && value && <input type="hidden" name={name} value="on" disabled={disabled} />}
    </div>
  )
}
