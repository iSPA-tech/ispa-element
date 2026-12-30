'use client'

/*
 * What it does: Action button that also renders as a link, with colour variants, five sizes and a loading state.
 * Needs: @ispa-tech/element-css/button.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/button
 */
import { BUTTON_SIZE, bemClasses, buttonRecipe, guardBusySubmit, warnUnknownValue } from '@ispa-tech/element-core'
import { Children, forwardRef, useEffect, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type MouseEvent, type ReactNode, type Ref } from 'react'
import { cx } from '../cx'
import { useForwarded } from '../field'

export interface IButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick'>, Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel' | 'download'> {
  /** `default`, `primary`, `ghost`, `success`, `warning`, `danger`, `info`, `link`, `text` or `dashed`. */
  variant?: string
  /** `default`, `flat` or `circle`. A `circle` with an `icon` and no children is a real circle; with children it is a pill. */
  shape?: string
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size?: string
  /** Busy: it keeps the focus and ignores presses. */
  loading?: boolean
  block?: boolean
  /** A destructive action, red in the style of the variant. */
  danger?: boolean
  /** Before the label; the spinner takes its place while loading. */
  icon?: ReactNode
  type?: 'button' | 'submit' | 'reset'
  onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void
}

const ALIASES: Record<string, string> = {
  neutral: 'default', muted: 'ghost', secondary: 'ghost', 'tone-success': 'success', 'tone-warning': 'warning', 'tone-danger': 'danger', 'tone-info': 'info',
}

export const IButton = forwardRef(function IButton(
  { variant = 'default', shape, size, loading = false, disabled = false, block, danger, icon, type = 'button', href, onClick, className, children, ...rest }: IButtonProps,
  ref: Ref<HTMLButtonElement>,
) {
  const named = Object.hasOwn(ALIASES, variant) ? ALIASES[variant]! : variant
  const look = danger && Object.hasOwn(buttonRecipe.variants.look!, `${named}-danger`) ? `${named}-danger` : named
  // A development server says which variant or size it does not know; the names come from the recipe that draws them.
  try {
    if (process.env.NODE_ENV === 'development') {
      const looks = Object.keys(buttonRecipe.variants.look!)
      // A `-danger` entry is how the recipe draws `danger`, not a value to suggest; one that is passed still draws itself.
      if (!looks.includes(named)) warnUnknownValue('IButton', 'variant', variant, [...new Set([...looks.filter((name) => !name.endsWith('-danger')), ...Object.keys(ALIASES)])], 'default')
      warnUnknownValue('IButton', 'size', size, Object.keys(BUTTON_SIZE), 'base')
    }
  } catch {
    // A page without a bundler has no `process`.
  }
  const round = shape === 'circle'
  const { root, parts } = bemClasses(buttonRecipe, { look, size, square: shape === 'flat', round, block, 'icon-only': round && !block && Children.toArray(children).every((child) => child === '') })
  const inactive = disabled || loading
  const [button, setButton] = useForwarded<HTMLButtonElement>(ref)
  const submits = type === 'submit' && href === undefined
  // The blocked press covers this button; while it is loading its form is not sent another way either.
  useEffect(() => (submits && button.current ? guardBusySubmit(button.current) : undefined), [submits, button])
  const shared = {
    className: cx(root, className),
    'aria-busy': loading || undefined,
    'aria-disabled': inactive || undefined,
    // In the capture phase, so an inactive button also stops a form submit and any listener of the page.
    onClickCapture: (event: MouseEvent) => {
      if (!inactive) return
      event.preventDefault()
      event.stopPropagation()
    },
    onClick,
  }
  const content = (
    <>
      {loading ? <span className={parts.spinner} aria-hidden="true" data-part="spinner" /> : icon}
      {children}
    </>
  )
  if (href !== undefined)
    return (
      // A disabled link is out of the tab order; a busy one keeps the focus.
      <a {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)} {...shared} ref={setButton as unknown as Ref<HTMLAnchorElement>} href={href} tabIndex={disabled ? -1 : rest.tabIndex}>
        {content}
      </a>
    )
  return (
    <button {...rest} {...shared} ref={setButton} type={type} disabled={disabled}>
      {content}
    </button>
  )
})
