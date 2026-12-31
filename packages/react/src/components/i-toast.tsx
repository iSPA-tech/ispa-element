'use client'

/*
 * What it does: Host for short messages that stack in a corner and leave by themselves, raised from code with message or useToast.
 * Needs: @ispa-tech/element-css/toast.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/toast
 */
import { bemClasses, CLOSE_ICON, createAnnouncer, followTopDialog, hovers, raiseHost, readDuration, runToastAction, STATUS_ICONS, toastRecipe, type Toast } from '@ispa-tech/element-core'
import { useEffect, useRef, useState, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useBrowserLayoutEffect } from '../field'
import { followScreenLimit, toastQueue } from '../toast'

/** Attributes of the host. The messages come from `message`. */
export type IToastProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onFocus'>

/** A message on the page. One that is `leaving` has left the queue and only fades out. */
type Shown = Toast<ReactNode> & { leaving?: boolean }

/** `next`, with the messages of `before` that are not in it any more still in their places. */
function withLeaving(before: Shown[], next: Shown[]): Shown[] {
  const list = [...next]
  before.forEach((toast, i) => {
    if (list.some((one) => one.id === toast.id)) return
    const previous = before[i - 1]?.id
    list.splice(list.findIndex((one) => one.id === previous) + 1, 0, { ...toast, leaving: true })
  })
  return list
}

/** How far a finger pushes a message to the side to dismiss it. */
const SWIPE = 80

/** Put one near the root of the application, inside `IspaProvider`. It draws nothing until a message is raised. */
export function IToast({ className, ...rest }: IToastProps) {
  const { t } = useIspaConfig()
  const queue = toastQueue()
  // The host moves into the modal dialog on top and back, and its messages have to live through that. React would draw them anew in another
  // container, so the container is an element of our own that is moved as it is.
  const [container, setContainer] = useState<HTMLElement | null>(null)
  const [list, setList] = useState<Shown[]>([])
  const shown = useRef(list)
  const host = useRef<HTMLDivElement>(null)
  const polite = useRef<HTMLDivElement>(null)
  const assertive = useRef<HTMLDivElement>(null)
  const voices = useRef<{ polite: ReturnType<typeof createAnnouncer>; assertive: ReturnType<typeof createAnnouncer> } | null>(null)
  // A message is announced once, and again when it is replaced or counted again.
  const announced = useRef(new Map<string, { content: ReactNode; count?: number; variant: Shown['variant'] }>())
  // The message that had the focus before the list changed, and where the focus was before it came into the stack.
  const held = useRef<{ id: string; index: number } | null>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  // Matched by dataset, not by a selector: an id is a key of the page and may hold any character.
  const item = (id: string) => Array.from(host.current?.querySelectorAll<HTMLElement>('[data-part="toast"]') ?? []).find((el) => el.dataset.id === id)
  const holdsFocus = (id: string) => item(id)?.contains(document.activeElement) ?? false

  useEffect(() => {
    const el = document.createElement('div')
    el.style.display = 'contents'
    document.body.append(el)
    setContainer(el)
    return () => el.remove()
  }, [])

  // While a modal dialog is open the host lives inside it: the page behind the dialog is covered and inert.
  useEffect(() => {
    if (!container) return
    let stop = () => {}
    // A dialog that React takes off the page closes only after that, and would take the host with it.
    const removed = new MutationObserver(() => void (container.isConnected || follow()))
    const place = (dialog: HTMLElement | null) => {
      const parent = dialog ?? document.body
      if (container.parentNode === parent && container.isConnected) return
      parent.append(container)
      removed.disconnect()
      if (dialog) removed.observe(document, { childList: true, subtree: true })
      if (host.current) raiseHost(host.current, dialog !== null)
      // A move drops the focus without an event.
      for (const toast of shown.current) if (!holdsFocus(toast.id)) queue.resume(toast.id, 'focus')
    }
    function follow() {
      stop()
      stop = followTopDialog(place)
    }
    follow()
    return () => {
      stop()
      removed.disconnect()
    }
  }, [container, queue])

  useEffect(() => {
    if (!container) return
    const said = announced.current
    const writer = (region: typeof polite) => createAnnouncer((text) => void (region.current && (region.current.textContent = text)))
    const speak = (voices.current = { polite: writer(polite), assertive: writer(assertive) })
    const timers = new Map<string, ReturnType<typeof setTimeout>>()
    const show = (next: Shown[]) => setList((shown.current = next))
    // Before subscribing: the first list is already cut to this screen.
    const stopLimit = followScreenLimit(queue)
    const unsubscribe = queue.subscribe((next) => {
      const live = shown.current.filter((toast) => !toast.leaving)
      const index = live.findIndex((toast) => holdsFocus(toast.id))
      if (index >= 0) held.current ??= { id: live[index]!.id, index }
      // 0 for people who asked for less motion: the message is gone at once.
      const fade = host.current ? readDuration(host.current, '--transition-duration-fast') : 0
      const all = fade ? withLeaving(shown.current, next) : next
      for (const { id, leaving } of all as Shown[]) {
        if (leaving && !timers.has(id)) timers.set(id, setTimeout(() => (timers.delete(id), show(shown.current.filter((toast) => toast.id !== id || !toast.leaving))), fade))
        if (!leaving && timers.has(id)) (clearTimeout(timers.get(id)), timers.delete(id))
      }
      show(all)
    })
    return () => {
      unsubscribe()
      stopLimit()
      timers.forEach((timer) => clearTimeout(timer))
      speak.polite.stop()
      speak.assertive.stop()
      said.clear()
      // No pointer or focus will leave a message that is gone from the page: the next host must not get it held.
      for (const { id } of shown.current) (queue.resume(id), queue.resume(id, 'focus'))
      shown.current = []
    }
  }, [container, queue])

  const countText = (count: number) => t('ispa.toast.count', '{count} times').replace('{count}', String(count))

  useBrowserLayoutEffect(() => {
    const live = list.filter((toast) => !toast.leaving)
    keepFocus(live)
    for (const toast of list) item(toast.id)?.toggleAttribute('inert', toast.leaving === true)

    for (const id of announced.current.keys()) if (!live.some((toast) => toast.id === id)) announced.current.delete(id)
    for (const toast of live) {
      const said = announced.current.get(toast.id)
      if (said && said.content === toast.content && said.count === toast.count && said.variant === toast.variant) continue
      announced.current.set(toast.id, { content: toast.content, count: toast.count, variant: toast.variant })
      // The words that were drawn, whatever the content is made of.
      const text = item(toast.id)?.querySelector('[data-part="content"]')?.textContent?.trim() ?? ''
      voices.current?.[toast.variant === 'danger' ? 'assertive' : 'polite'].say(toast.count ? `${text}, ${countText(toast.count)}` : text)
    }
  }, [list])

  /** The message with the focus has left: on to the one that took its place, else the one before, else to where the focus came from. */
  function keepFocus(live: Shown[]) {
    const was = held.current
    held.current = null
    if (!was) return
    const same = live.find((toast) => toast.id === was.id)
    // Replaced by its key, and the button with the focus may be gone.
    if (same && holdsFocus(was.id)) return
    const target = same ?? live[was.index] ?? live[was.index - 1]
    if (target) return item(target.id)?.querySelector<HTMLElement>('[data-part="dismiss"]')?.focus()
    const back = returnTo.current
    returnTo.current = null
    if (back?.isConnected) back.focus()
    // Nothing to return to: the focus is not left on a message that goes away.
    else if (document.activeElement instanceof HTMLElement && host.current?.contains(document.activeElement)) document.activeElement.blur()
  }

  function act(toast: Shown) {
    // A second press may come before the message is drawn as gone.
    if (!shown.current.some((one) => one.id === toast.id && !one.leaving)) return
    if (toast.action) runToastAction(toast.action)
    queue.dismiss(toast.id)
  }

  // Touch only. The way of the finger is written straight to the element: nothing has to be drawn again.
  const drag = useRef<{ el: HTMLElement; start: number; dx: number } | null>(null)
  const swipe = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'touch') drag.current = { el: event.currentTarget, start: event.clientX, dx: 0 }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (drag.current?.el !== event.currentTarget) return
      drag.current.dx = Math.max(0, event.clientX - drag.current.start)
      event.currentTarget.style.setProperty('--dx', `${drag.current.dx}px`)
    },
  }
  function endSwipe(event: PointerEvent<HTMLElement>, id: string) {
    const last = drag.current
    if (last?.el !== event.currentTarget) return
    drag.current = null
    if (event.type === 'pointerup' && last.dx > SWIPE) queue.dismiss(id)
    else event.currentTarget.style.setProperty('--dx', '0px')
  }

  if (!container) return null
  const { root, parts } = bemClasses(toastRecipe)
  return createPortal(
    <div
      {...rest}
      ref={host}
      className={cx('i-toast', root, className)}
      onFocus={(event) => {
        const from = event.relatedTarget
        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnTo.current = from
      }}
    >
      {/* Here before any message, which is what makes a screen reader announce reliably. The messages themselves are not live regions. */}
      <div ref={polite} className={parts['sr-only']} role="status" aria-live="polite" aria-atomic="true" data-part="announcer" />
      <div ref={assertive} className={parts['sr-only']} role="alert" aria-live="assertive" aria-atomic="true" data-part="announcer" />
      {/* A landmark while there is a message, so that its buttons are found from anywhere in the page. */}
      <div className={parts.list} role={list.length ? 'region' : undefined} aria-label={list.length ? t('ispa.toast.label', 'Messages') : undefined}>
        {list.map((toast) => {
          const look = bemClasses(toastRecipe, { tone: toast.variant, leaving: toast.leaving }).parts
          return (
            <div
              key={toast.id}
              className={look.item}
              data-id={toast.id}
              data-variant={toast.variant}
              data-part="toast"
              onPointerEnter={(event) => hovers(event) && queue.pause(toast.id)}
              onPointerLeave={(event) => hovers(event) && queue.resume(toast.id)}
              onFocus={() => queue.pause(toast.id, 'focus')}
              onBlur={() => queue.resume(toast.id, 'focus')}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return
                // Used up here, so the dialog around the host stays open.
                event.preventDefault()
                queue.dismiss(toast.id)
              }}
              {...swipe}
              onPointerUp={(event) => endSwipe(event, toast.id)}
              onPointerCancel={(event) => endSwipe(event, toast.id)}
            >
              {toast.variant === 'loading' ? (
                <span className={look.ring} aria-hidden="true" data-part="icon" />
              ) : (
                <svg className={look.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
                  <path fillRule="evenodd" clipRule="evenodd" d={STATUS_ICONS[toast.variant]} />
                </svg>
              )}
              <div className={look.content} data-part="content">
                {toast.content}
              </div>
              {toast.count && (
                <>
                  <span className={look.count} aria-hidden="true" data-part="count">
                    ×{toast.count}
                  </span>
                  <span className={look['sr-only']}>{countText(toast.count)}</span>
                </>
              )}
              {toast.action && (
                <button type="button" className={look.action} data-part="action" onClick={() => act(toast)}>
                  {toast.action.label}
                </button>
              )}
              <button type="button" className={look.dismiss} aria-label={t('ispa.toast.dismiss', 'Dismiss')} data-part="dismiss" onClick={() => queue.dismiss(toast.id)}>
                <svg className={look['dismiss-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" clipRule="evenodd" d={CLOSE_ICON} />
                </svg>
              </button>
            </div>
          )
        })}
      </div>
    </div>,
    container,
  )
}
