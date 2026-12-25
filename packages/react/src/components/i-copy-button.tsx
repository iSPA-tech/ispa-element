'use client'

/*
 * What it does: A button that copies a value or the text of another element to the clipboard, then says so for a moment.
 * Needs: @ispa-tech/element-css/copy-button.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/copy-button
 */
import { bemClasses, CLOSE_ICON, copyButtonRecipe, copyText, recipeValue } from '@ispa-tech/element-core'
import { useEffect, useRef, useState, type HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface ICopyButtonProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onCopy' | 'onError'> {
  /** The text to copy. */
  value?: string
  /** CSS selector of an element whose text is copied when there is no `value`. */
  target?: string
  /** `default`, `primary`, `ghost`, `text` or `link`; anything else renders as `default`. */
  variant?: string
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size?: string
  /** Visible label and accessible name. */
  label?: string
  copiedLabel?: string
  failedLabel?: string
  /** Milliseconds the copied state stays. */
  timeout?: number
  disabled?: boolean
  onCopy?: (text: string) => void
  onError?: () => void
}

type State = 'idle' | 'copied' | 'failed'

export function ICopyButton({ value, target, variant, size, label, copiedLabel, failedLabel, timeout = 2000, disabled, onCopy, onError, className, children, ...rest }: ICopyButtonProps) {
  const { t } = useIspaConfig()
  const [state, setState] = useState<State>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const labels: Record<State, string> = {
    idle: label || t('ispa.copy-button.copy', 'Copy'),
    copied: copiedLabel || t('ispa.copy-button.copied', 'Copied'),
    failed: failedLabel || t('ispa.copy-button.failed', 'Copy failed, select the text'),
  }
  // `-off` values are for a disabled button, not for the page to ask for.
  const asked = variant === 'muted' || variant === 'secondary' ? 'ghost' : variant
  const look = recipeValue(copyButtonRecipe, 'look', asked?.endsWith('-off') ? undefined : asked)
  const { root, parts } = bemClasses(copyButtonRecipe, { look: disabled ? `${look}-off` : look, size, state })

  const run = async () => {
    const text = value || (target ? (document.querySelector(target)?.textContent ?? '') : '')
    const ok = await copyText(text)
    clearTimeout(timer.current)
    if (ok) {
      setState('copied')
      onCopy?.(text)
    } else {
      setState('failed')
      // The person can still copy by hand.
      const el = target ? document.querySelector(target) : null
      if (el) window.getSelection()?.selectAllChildren(el)
      onError?.()
    }
    timer.current = setTimeout(() => setState('idle'), timeout)
  }

  return (
    <span {...rest} className={cx('i-copy-button', root, className)} data-state={state}>
      <button type="button" className={parts.button} disabled={disabled} aria-disabled={disabled || undefined} aria-label={children ? labels.idle : undefined} onClick={() => void run()}>
        <span className={parts.icon} aria-hidden="true">
          <svg className={parts['copy-icon']} viewBox="0 0 20 20" fill="currentColor">
            <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
            <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.44A1.5 1.5 0 008.378 6H4.5z" />
          </svg>
          <svg className={parts['check-icon']} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" clipRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" />
          </svg>
          <svg className={parts['cross-icon']} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" clipRule="evenodd" d={CLOSE_ICON} />
          </svg>
        </span>
        {children ?? labels[state]}
      </button>
      <span className={parts.live} role="status" aria-live="polite" data-part="live-region">
        {state === 'idle' ? '' : labels[state]}
      </span>
    </span>
  )
}
