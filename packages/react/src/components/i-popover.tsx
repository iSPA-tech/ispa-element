'use client'

/*
 * What it does: Panel with a title and content that opens beside an element on hover, click or focus.
 * Needs: @ispa-tech/element-css/popover.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/popover
 */
import { anchorTo, bemClasses, isUnderDialog, ownPanel, popoverRecipe, type Placement, isImeKey } from '@ispa-tech/element-core'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../cx'

export type PopoverTrigger = 'hover' | 'click' | 'focus'

export interface IPopoverProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'content'> {
  /** The element the panel opens beside. */
  children?: ReactNode
  title?: ReactNode
  content?: ReactNode
  placement?: Placement
  /** What opens it: one name or a list. */
  trigger?: PopoverTrigger | PopoverTrigger[]
  /** Open or not. Left out, the popover opens and closes by itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

const DELAY = 100
// Only an element with a role that supports them may carry `aria-haspopup` and `aria-expanded`.
const EXPOSES = 'button, a[href], summary, [role="button"], [role="link"], [role="combobox"], [role="menuitem"]'
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function IPopover({ children, title, content, placement = 'top', trigger = 'hover', open, onOpenChange, className, ...rest }: IPopoverProps) {
  const { root, parts } = bemClasses(popoverRecipe)
  const titleId = useId()
  const [inner, setInner] = useState(false)
  const shown = open ?? inner
  const triggers = Array.isArray(trigger) ? trigger : [trigger]
  const on = (name: PopoverTrigger) => triggers.includes(name)

  const wrap = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  // The wrapper has no box of its own, so the panel stands beside the first element in it.
  const anchor = () => (wrap.current?.firstElementChild as HTMLElement | null) ?? null
  // A button deeper in the trigger is the one that opens the panel for a screen reader.
  const control = () => {
    const el = anchor()
    return el?.matches(EXPOSES) ? el : (el?.querySelector<HTMLElement>(EXPOSES) ?? null)
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const returnFocus = useRef(false)
  const latest = useRef({ shown, onOpenChange })
  useBrowserLayoutEffect(() => void (latest.current = { shown, onOpenChange }))
  const set = useCallback((next: boolean, focusTrigger = false) => {
    clearTimeout(timer.current)
    if (next === latest.current.shown) return
    if (!next) returnFocus.current = focusTrigger || panel.current?.contains(document.activeElement) === true
    setInner(next)
    latest.current.onOpenChange?.(next)
  }, [])
  const later = (next: boolean) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => set(next), DELAY)
  }
  const closeSoon = () => (on('hover') || on('focus')) && later(false)
  const stay = () => clearTimeout(timer.current)
  useEffect(() => stay, [])

  // Behind an open modal dialog a panel in the body would not show, so it goes into the dialog its trigger is in.
  useBrowserLayoutEffect(() => setHost(shown ? ((wrap.current?.closest('dialog[open]') as HTMLElement | null) ?? document.body) : null), [shown])
  useBrowserLayoutEffect(() => {
    const el = control()
    el?.setAttribute('aria-haspopup', 'dialog')
    el?.setAttribute('aria-expanded', String(shown))
  })
  useBrowserLayoutEffect(() => {
    const beside = anchor()
    if (!host || !beside || !panel.current) return
    ownPanel(panel.current, control() ?? beside)
    return anchorTo(beside, panel.current, { placement, offset: 8 })
  }, [host, placement])

  useEffect(() => {
    if (!shown) return
    const inside = (target: EventTarget | null) => target instanceof Node && (panel.current?.contains(target) || wrap.current?.contains(target))
    const onOutside = (event: Event) => {
      if (!inside(event.target)) set(false)
    }
    const onKey = (event: KeyboardEvent) => {
      // A dialog over the panel is the layer on top: the key is for it.
      if (event.key !== 'Escape' || isImeKey(event) || (panel.current && isUnderDialog(panel.current, event))) return
      event.preventDefault()
      event.stopPropagation()
      // The focus goes back only when it was here: a panel opened by the pointer must not take it from another field.
      const active = document.activeElement
      set(false, !active || active === document.body || wrap.current?.contains(active) === true)
    }
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('keydown', onKey, true)
      if (returnFocus.current) (control() ?? anchor())?.focus()
      returnFocus.current = false
    }
  }, [shown, set])

  // React sends the events of the panel up to the parents of the popover, not to the wrapper: it is a sibling.
  const onPanelBlur = (event: FocusEvent) => {
    const to = event.relatedTarget
    if (on('focus') && to && !panel.current?.contains(to)) closeSoon()
  }
  return (
    <>
      <span
        ref={wrap}
        className={parts.trigger}
        onMouseEnter={() => on('hover') && (shown ? stay() : later(true))}
        onMouseLeave={closeSoon}
        onClick={() => on('click') && set(!shown)}
        onFocus={() => on('focus') && set(true)}
        onBlur={closeSoon}
      >
        {children}
      </span>
      {host &&
        createPortal(
          <div
            role="dialog"
            aria-labelledby={title ? titleId : undefined}
            {...rest}
            ref={panel}
            className={cx(root, className)}
            onMouseEnter={stay}
            onMouseLeave={closeSoon}
            onFocus={stay}
            onBlur={onPanelBlur}
          >
            {title && (
              <div id={titleId} className={parts.title} data-part="title">
                {title}
              </div>
            )}
            <div className={parts.content} data-part="content">
              {content}
            </div>
          </div>,
          host,
        )}
    </>
  )
}
