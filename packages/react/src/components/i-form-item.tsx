'use client'

/*
 * What it does: A label, its control, and the lines under it; the control inside takes its id, description and error state from here.
 * Needs: @ispa-tech/element-css/form-item.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/form-item
 */
import { bemClasses, formItemRecipe } from '@ispa-tech/element-core'
import { useCallback, useId, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { FieldContext } from '../field'

export interface IFormItemProps extends HTMLAttributes<HTMLDivElement> {
  label?: ReactNode
  /** The id of the control, when the control has one of its own. */
  htmlFor?: string
  /** Shows the star and says so to the control. It checks nothing. */
  required?: boolean
  /** The message under the control; it also marks the control. */
  error?: ReactNode
  /** A line under the control, replaced by `error`. */
  help?: ReactNode
  /** A grey line under that. */
  extra?: ReactNode
  layout?: 'vertical' | 'horizontal'
  /** `error`, `warning` or `success`. */
  status?: string
}

export function IFormItem({ label, htmlFor, required, error, help, extra, layout, status, className, children, ...rest }: IFormItemProps) {
  const generated = useId()
  const id = htmlFor ?? `${generated}-control`
  const message = error || help
  const state = status ?? (error ? 'error' : undefined)
  const { root, parts } = bemClasses(formItemRecipe, { layout, tone: state, gap: !message })
  const [groups, setGroups] = useState(0)
  const group = useCallback(() => {
    setGroups((n) => n + 1)
    return () => setGroups((n) => n - 1)
  }, [])
  const describedBy = [message && `${generated}-help`, extra && `${generated}-extra`].filter(Boolean).join(' ') || undefined
  const labelId = label ? `${generated}-label` : undefined
  const field = useMemo(() => ({ id, labelId, describedBy, status: state, required, group }), [id, labelId, describedBy, state, required, group])

  return (
    <div {...rest} className={cx(root, className)} data-status={state}>
      {label && (
        <label id={labelId} className={parts.label} htmlFor={groups ? undefined : id} data-part="label">
          {required && (
            <span className={parts.required} aria-hidden="true" data-part="required">
              *
            </span>
          )}
          {label}
        </label>
      )}
      <div className={parts.body}>
        <div className={parts.control} data-part="control">
          <div className={parts.field}>
            <FieldContext.Provider value={field}>{children}</FieldContext.Provider>
          </div>
        </div>
        {message && (
          <div id={`${generated}-help`} className={parts.help} role={error ? 'alert' : undefined} data-part="help">
            {message}
          </div>
        )}
        {extra && (
          <div id={`${generated}-extra`} className={parts.extra} data-part="extra">
            {extra}
          </div>
        )}
      </div>
    </div>
  )
}
