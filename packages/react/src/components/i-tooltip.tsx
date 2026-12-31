'use client'

/*
 * What it does: Short hint that appears beside an element on hover and on keyboard focus.
 * Needs: @ispa-tech/element-css/tooltip.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/tooltip
 */
import { anchorTo, bemClasses, tooltipRecipe, type Placement, isImeKey } from '@ispa-tech/element-core'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../cx'

export interface ITooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The element the hint stands beside. */
  children?: ReactNode
  /** The hint. Empty, there is no tooltip. */
  title?: ReactNode
  placement?: Placement
  /** Open or not. Left out, the tooltip opens and closes by itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Seconds the pointer rests on the trigger before the tooltip opens. */
  mouseEnterDelay?: number
}

/** How long the pointer may be off both the trigger and the tooltip, on its way from one to the other. */
const LEAVE_DELAY = 100
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function ITooltip({ children, title, placement = 'top', open, onOpenChange, mouseEnterDelay = 0.1, className, ...rest }: ITooltipProps) {
  const { root, parts } = bemClasses(tooltipRecipe)
  const id = useId()
  const [inner, setInner] = useState(false)
  const hasTitle = Boolean(title)
  const shown = (open ?? inner) && hasTitle

  const wrap = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  // A disabled control gets no focus and no pointer events, so the wrapper stands in for it: it takes a box and a tab stop.
  const [standing, setStanding] = useState(false)
  const first = () => (wrap.current?.firstElementChild as HTMLElement | null) ?? null
  const control = () => {
    const el = first()
    return el?.matches(FOCUSABLE) ? el : (el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)
  }

  const check = useCallback(() => setStanding(wrap.current?.firstElementChild?.matches(':disabled') === true || control()?.matches(':disabled') === true), [])
  useBrowserLayoutEffect(check)
  // The trigger may disable itself without this component rendering again.
  useEffect(() => {
    const observer = new MutationObserver(check)
    observer.observe(wrap.current!, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] })
    return () => observer.disconnect()
  }, [check])
  useBrowserLayoutEffect(() => {
    const el = standing ? first() : null
    if (!el) return
    const before = el.style.pointerEvents
    el.style.pointerEvents = 'none'
    return () => void (el.style.pointerEvents = before)
  })

  const enterTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const clearTimers = () => {
    clearTimeout(enterTimer.current)
    clearTimeout(leaveTimer.current)
  }
  const latest = useRef({ open: open ?? inner, onOpenChange })
  useBrowserLayoutEffect(() => void (latest.current = { open: open ?? inner, onOpenChange }))
  const set = useCallback((next: boolean) => {
    clearTimers()
    if (next === latest.current.open) return
    setInner(next)
    latest.current.onOpenChange?.(next)
  }, [])
  const openSoon = () => {
    clearTimers()
    if (mouseEnterDelay > 0) enterTimer.current = setTimeout(() => set(true), mouseEnterDelay * 1000)
    else set(true)
  }
  const closeSoon = () => {
    clearTimers()
    leaveTimer.current = setTimeout(() => set(false), LEAVE_DELAY)
  }
  const stay = () => clearTimeout(leaveTimer.current)
  useEffect(() => clearTimers, [])

  // Behind an open modal dialog a panel in the body would not show, so it goes into the dialog its trigger is in.
  useBrowserLayoutEffect(() => setHost(shown ? ((wrap.current?.closest('dialog[open]') as HTMLElement | null) ?? document.body) : null), [shown])
  useBrowserLayoutEffect(() => {
    const beside = standing ? wrap.current : first()
    if (host && beside && panel.current) return anchorTo(beside, panel.current, { placement, offset: 6 })
  }, [host, placement, standing])
  // The description goes to the element that takes the focus, next to any description it already has.
  useBrowserLayoutEffect(() => {
    const el = standing ? wrap.current : control()
    if (!shown || !el) return
    const others = () => (el.getAttribute('aria-describedby') ?? '').split(' ').filter((name) => name && name !== id)
    el.setAttribute('aria-describedby', [...others(), id].join(' '))
    return () => {
      const rest = others().join(' ')
      if (rest) el.setAttribute('aria-describedby', rest)
      else el.removeAttribute('aria-describedby')
    }
  })

  useEffect(() => {
    if (!shown) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isImeKey(event)) return
      // Used up here, so a dialog around the trigger stays open: the next Escape is for the dialog.
      event.preventDefault()
      set(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shown, set])

  return (
    <>
      <span
        ref={wrap}
        className={standing ? parts.stand : parts.trigger}
        tabIndex={standing ? 0 : undefined}
        data-part={standing ? 'trigger' : undefined}
        onMouseEnter={openSoon}
        onMouseLeave={closeSoon}
        onFocus={() => set(true)}
        onBlur={closeSoon}
      >
        {children}
      </span>
      {host &&
        shown &&
        createPortal(
          // The pointer may rest on the tooltip: it stays open, so its text can be read and selected.
          <div {...rest} ref={panel} id={id} role="tooltip" className={cx('i-tooltip', root, className)} onMouseEnter={stay} onMouseLeave={closeSoon}>
            {title}
          </div>,
          host,
        )}
    </>
  )
}
