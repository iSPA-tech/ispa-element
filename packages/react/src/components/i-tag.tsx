'use client'

/*
 * What it does: Small label for a category or a state, in a preset or a custom colour, with an optional close button.
 * Needs: @ispa-tech/element-css/tag.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/tag
 */
import { bemClasses, CLOSE_ICON, tagFill, tagRecipe } from '@ispa-tech/element-core'
import { useState, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface ITagProps extends HTMLAttributes<HTMLSpanElement> {
  /** A state name, a palette name, an opaque hex or rgb colour (`#1e3a8a`), or `none` for a class of your own. */
  color?: string
  /** End with a close button. */
  closable?: boolean
  bordered?: boolean
  icon?: ReactNode
  /** The tag hides itself unless this calls `preventDefault`. */
  onClose?: (event: MouseEvent<HTMLButtonElement>) => void
}

export function ITag({ color = 'default', closable, bordered = true, icon, onClose, className, style, children, ...rest }: ITagProps) {
  const { t } = useIspaConfig()
  const [visible, setVisible] = useState(true)
  if (!visible) return null

  const fill = Object.hasOwn(tagRecipe.variants.tone!, color) ? null : tagFill(color)
  const { root, parts } = bemClasses(tagRecipe, { tone: fill ? false : color, borderless: !bordered })

  function close(event: MouseEvent<HTMLButtonElement>) {
    onClose?.(event)
    if (event.defaultPrevented) return
    // The button goes away with the tag, so the focus moves to the close button of the tag beside it.
    const button = event.currentTarget
    if (document.activeElement === button) {
      const all = [...(button.parentElement?.parentElement?.querySelectorAll<HTMLElement>(':scope > .ispa-tag > [data-part="close"]') ?? [])]
      const at = all.indexOf(button)
      ;(all[at + 1] ?? all[at - 1])?.focus()
    }
    setVisible(false)
  }

  return (
    <span {...rest} className={cx(root, className)} style={fill ? { ...fill, ...style } : style}>
      {icon}
      {children}
      {closable && (
        <button type="button" className={parts.close} aria-label={t('ispa.tag.close', 'Close')} data-part="close" onClick={close}>
          <svg className={parts['close-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" clipRule="evenodd" d={CLOSE_ICON} />
          </svg>
        </button>
      )}
    </span>
  )
}
