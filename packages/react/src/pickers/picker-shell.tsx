'use client'

// The frame of a picker: the field box, the suffix with the clear button, and the floating panel.
import { anchorTo, bemClasses, CLOSE_ICON, isUnderDialog, movePanelFocus, pickerPanelRecipe, pickerRecipe, pressGoesOn, recipeValue } from '@ispa-tech/element-core'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../cx'

// A width that utility classes of the page set on the root: the default width, or the limit to the container, steps aside.
const SETS_WIDTH = /(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/
const SETS_MAX_WIDTH = /(?:^|\s)!?(?:[\w-]+:)*max-w-/

export const setsWidth = (className = '') => SETS_WIDTH.test(className)

export interface PickerShellProps {
  open: boolean
  size?: string
  status?: string
  disabled: boolean
  className?: string
  /** Classes of the picker itself, beside those of the frame. */
  extraClass?: string
  style?: CSSProperties
  icon?: 'calendar' | 'clock'
  canClear: boolean
  clearLabel: string
  panelId: string
  panelLabel: string
  /** Tab in the field (`tab`), or a press outside: `on` something that acts or takes text, or on the empty page (`outside`). */
  onClose: (how: 'tab' | 'on' | 'outside') => void
  onEscape: () => void
  /** Tab went past the last stop of the panel: close and focus the field at once, so the browser's own Tab goes on from there. */
  onLeave: () => void
  onClear: () => void
  children: ReactNode
  panel: ReactNode
  /** The place of a message under the field; `noted` when it says something, and the field then keeps its height. */
  note?: ReactNode
  noted?: boolean
}

export function PickerShell({ open, size, status, disabled, className, extraClass, style, icon = 'calendar', canClear, clearLabel, panelId, panelLabel, onClose, onEscape, onLeave, onClear, children, panel, note, noted }: PickerShellProps) {
  const root = useRef<HTMLSpanElement>(null)
  const [host, setHost] = useState<Element | null>(null)
  const [panelEl, setPanelEl] = useState<HTMLDivElement | null>(null)
  const sizeName = recipeValue(pickerRecipe, 'size', size)
  const classes = bemClasses(pickerRecipe, {
    size: sizeName,
    height: `${noted ? 'noted' : 'h'}-${sizeName}`,
    tone: disabled ? 'default' : status,
    disabled,
    capped: !SETS_MAX_WIDTH.test(className ?? ''),
    clearable: canClear,
  })

  // A panel in `body` is hidden behind an open modal dialog, so a field inside a dialog gets its panel inside that dialog.
  useEffect(() => {
    setHost(open ? (root.current?.closest('dialog[open]') ?? document.body) : null)
  }, [open])

  const handlers = useRef({ onClose, onEscape, onLeave })
  useEffect(() => {
    handlers.current = { onClose, onEscape, onLeave }
  })
  useEffect(() => {
    if (!open) return
    const panelNow = () => document.getElementById(panelId)
    const onOutside = (event: Event) => {
      const target = event.target as Node
      if (root.current?.contains(target) || panelNow()?.contains(target)) return
      handlers.current.onClose(root.current && pressGoesOn(event, root.current) ? 'on' : 'outside')
    }
    const onKey = (event: KeyboardEvent) => {
      const el = panelNow()
      if (event.key === 'Escape') {
        // A dialog over the panel is the layer on top: the key is for it.
        if (el && isUnderDialog(el, event)) return
        event.preventDefault()
        event.stopPropagation()
        handlers.current.onEscape()
      } else if (event.key === 'Tab' && el?.contains(document.activeElement)) {
        if (movePanelFocus(el, event.shiftKey)) event.preventDefault()
        else handlers.current.onLeave()
      } else if (event.key === 'Tab' && root.current?.contains(document.activeElement)) handlers.current.onClose('tab')
    }
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open, panelId])

  useEffect(() => {
    if (panelEl && root.current) return anchorTo(root.current, panelEl, { placement: 'bottom-start', offset: 4 })
  }, [panelEl])

  return (
    <span ref={root} className={cx(classes.root, extraClass, className)} style={style} data-size={sizeName} data-open={open ? '' : undefined}>
      <span className={classes.parts.field} data-part="field" data-focus-ring="" aria-disabled={disabled ? 'true' : undefined}>
        {children}
        <span className={classes.parts.suffix} data-part="suffix">
          {/* The clear button takes the icon's place while the pointer is over the field. */}
          {canClear && (
            <button type="button" tabIndex={-1} className={classes.parts.clear} aria-label={clearLabel} data-part="clear" onMouseDown={(event) => event.preventDefault()} onClick={onClear}>
              <svg className={classes.parts['clear-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d={CLOSE_ICON} />
              </svg>
            </button>
          )}
          <svg className={classes.parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-part="icon">
            {icon === 'clock' ? (
              <>
                <circle cx="10" cy="10" r="7.25" />
                <path d="M10 5.5V10l3 2" />
              </>
            ) : (
              <>
                <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
                <path d="M3 8.5h14M7 3v3M13 3v3" />
              </>
            )}
          </svg>
        </span>
      </span>
      {note}
      {open &&
        host &&
        createPortal(
          <div
            id={panelId}
            ref={setPanelEl}
            className={bemClasses(pickerPanelRecipe, { padded: true }).root}
            role="dialog"
            aria-label={panelLabel}
            onMouseDown={(event) => event.preventDefault()}
          >
            {panel}
          </div>,
          host,
        )}
    </span>
  )
}
