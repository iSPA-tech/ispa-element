import { CLOSE_ICON, STATUS_ICONS, createAnnouncer, createToastQueue, hovers, type Toast, type ToastQueue, type ToastVariant } from '@ispa-tech/element-core'
import { followDialogs } from './message-host.ts'
import { uiString } from './strings.ts'

export type NotificationType = 'default' | 'info' | 'success' | 'warning' | 'danger'

/** The object form of a notification call (the 0.x object form, without a placement or an action). */
export type NotificationConfig = {
  /** The title. */
  message: string
  /** Text under the title. */
  description?: string
  /** Seconds on screen, default 4.5; 0 or null keeps it until it is closed. */
  duration?: number | null
  /** A second call with the same key replaces the notification in place. */
  key?: string
}
export type NotificationMethod = (config: NotificationConfig) => () => void
export type NotifyApi = {
  open: NotificationMethod
  success: NotificationMethod
  error: NotificationMethod
  warning: NotificationMethod
  info: NotificationMethod
  /** Close the notification with this key, or every notification. */
  dismiss: (key?: string) => void
}

/** What the queue holds for one notification: the shape of the Vue adapter, so a page with both has one stack. */
type Content = { type: NotificationType; title: string; description?: string; placement: string }

const DEFAULT_DURATION = 4.5
const QUEUE = Symbol.for('ispa-element.notification-queue')

/** The page's notification queue. The host (built on the first call) subscribes to it; `notify` pushes to it. */
export function notificationQueue(): ToastQueue<Content> {
  const store = globalThis as { [QUEUE]?: ToastQueue<Content> }
  return (store[QUEUE] ??= createToastQueue<Content>({ max: 8 }))
}

// Literal class names, as the Vue `i-notification` carries them. A site's Tailwind build does not read this package's
// code: `classes.txt` (see classes.ts) lists them.
export const NOTIFICATION_CLASSES = {
  host: 'i-notification pointer-events-none fixed inset-0 z-2000 m-0 h-auto w-auto border-0 bg-transparent overflow-visible p-0',
  announcer: 'sr-only',
  stack: 'absolute flex flex-col gap-2 p-4 sm:w-104 sm:max-w-full inset-x-0 top-0 sm:left-auto',
  item: 'pointer-events-auto flex animate-slide-in items-start gap-3 rounded-lg bg-surface p-4 text-sm text-ink shadow-lg inset-ring inset-ring-border expressive:[animation-duration:280ms] depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift',
  icon: 'size-5 shrink-0',
  text: 'min-w-0 flex-1 wrap-break-word',
  title: 'font-medium',
  description: 'mt-1 text-ink-muted',
  dismiss: '-m-1 inline-flex shrink-0 cursor-pointer rounded-md p-1 text-ink-muted hover:bg-surface-hover hover:text-ink',
  dismissIcon: 'size-4',
  tones: { info: 'text-info', success: 'text-success', warning: 'text-warning', danger: 'text-danger' } as Record<string, string>,
}

const SVG = 'http://www.w3.org/2000/svg'
type Item = Toast<Content>

function svg(path: string, className: string): SVGSVGElement {
  const el = document.createElementNS(SVG, 'svg')
  el.setAttribute('class', className)
  el.setAttribute('viewBox', '0 0 20 20')
  el.setAttribute('fill', 'currentColor')
  el.setAttribute('aria-hidden', 'true')
  const d = document.createElementNS(SVG, 'path')
  d.setAttribute('fill-rule', 'evenodd')
  d.setAttribute('clip-rule', 'evenodd')
  d.setAttribute('d', path)
  el.append(d)
  return el
}

function build(item: Item, queue: ToastQueue<Content>): HTMLElement {
  const el = document.createElement('div')
  el.className = NOTIFICATION_CLASSES.item
  el.dataset.id = item.id
  el.dataset.type = item.content.type
  el.dataset.part = 'notification'
  if (item.content.type !== 'default') {
    const icon = svg(STATUS_ICONS[item.content.type]!, `${NOTIFICATION_CLASSES.icon} ${NOTIFICATION_CLASSES.tones[item.content.type] ?? ''}`.trim())
    icon.dataset.part = 'icon'
    el.append(icon)
  }
  const text = document.createElement('div')
  text.className = NOTIFICATION_CLASSES.text
  const title = document.createElement('div')
  title.className = NOTIFICATION_CLASSES.title
  title.dataset.part = 'title'
  title.textContent = item.content.title
  text.append(title)
  if (item.content.description) {
    const description = document.createElement('div')
    description.className = NOTIFICATION_CLASSES.description
    description.dataset.part = 'description'
    description.textContent = item.content.description
    text.append(description)
  }
  const dismiss = document.createElement('button')
  dismiss.type = 'button'
  dismiss.className = NOTIFICATION_CLASSES.dismiss
  dismiss.dataset.part = 'dismiss'
  dismiss.setAttribute('aria-label', uiString('notification.dismiss', 'Dismiss'))
  dismiss.append(svg(CLOSE_ICON, NOTIFICATION_CLASSES.dismissIcon))
  dismiss.addEventListener('click', () => queue.dismiss(item.id))
  el.append(text, dismiss)
  // The timer of a notification stops while the pointer or the focus is on it; Escape dismisses the one in focus.
  el.addEventListener('pointerenter', (event) => hovers(event) && queue.pause(item.id))
  el.addEventListener('pointerleave', (event) => hovers(event) && queue.resume(item.id))
  el.addEventListener('focusin', () => queue.pause(item.id, 'focus'))
  el.addEventListener('focusout', () => queue.resume(item.id, 'focus'))
  el.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    // Used up here: a dialog the notification is shown in stays open.
    event.preventDefault()
    queue.dismiss(item.id)
  })
  return el
}

/**
 * The host: a fixed layer with two live regions (they exist before any message, which is what makes a screen reader
 * announce reliably) and one stack at the top right. It follows the queue: a key that is already there is replaced in
 * place, and when the notification in focus leaves, the focus moves to its neighbour or back to where it came from.
 */
function makeHost(queue: ToastQueue<Content>) {
  const host = document.createElement('div')
  host.className = NOTIFICATION_CLASSES.host
  host.dataset.part = 'root'
  const announcer = (live: 'polite' | 'assertive', role: string) => {
    const el = document.createElement('div')
    el.className = NOTIFICATION_CLASSES.announcer
    el.setAttribute('role', role)
    el.setAttribute('aria-live', live)
    el.setAttribute('aria-atomic', 'true')
    el.dataset.part = 'announcer'
    return el
  }
  const polite = announcer('polite', 'status')
  const assertive = announcer('assertive', 'alert')
  const stack = document.createElement('div')
  stack.className = NOTIFICATION_CLASSES.stack
  stack.dataset.part = 'stack'
  stack.dataset.placement = 'topRight'
  host.append(polite, assertive, stack)
  document.body.append(host)

  const elements = new Map<string, { el: HTMLElement; content: Content }>()
  const announced = new Map<string, Content>()
  // Where the focus was before it entered the stack.
  let returnTo: HTMLElement | null = null
  host.addEventListener('focusin', (event) => {
    const from = (event as FocusEvent).relatedTarget
    if (from instanceof HTMLElement && !host.contains(from)) returnTo = from
  })

  const sayPolite = createAnnouncer((words) => (polite.textContent = words))
  const sayAssertive = createAnnouncer((words) => (assertive.textContent = words))
  const announce = (item: Item) => {
    ;(item.variant === 'danger' ? sayAssertive : sayPolite).say([item.content.title, item.content.description].filter(Boolean).join('. '))
  }
  const stopFollowing = followDialogs(host, () => {
    for (const [id, entry] of elements) if (!entry.el.contains(document.activeElement)) queue.resume(id, 'focus')
  })

  const unsubscribe = queue.subscribe((list) => {
    const active = document.activeElement
    const order = Array.from(elements.keys())
    const focused = order.findIndex((id) => elements.get(id)!.el.contains(active))
    const replaced = new Set<string>()

    for (const [id, entry] of elements) {
      if (list.some((item) => item.id === id)) continue
      entry.el.remove()
      elements.delete(id)
    }
    list.forEach((item, index) => {
      let entry = elements.get(item.id)
      // Replaced under the same key: a new element in the same place.
      if (entry && entry.content !== item.content) {
        const next = build(item, queue)
        entry.el.replaceWith(next)
        replaced.add(item.id)
        entry = { el: next, content: item.content }
        elements.set(item.id, entry)
      } else if (!entry) {
        entry = { el: build(item, queue), content: item.content }
        elements.set(item.id, entry)
      }
      if (stack.children[index] !== entry.el) stack.insertBefore(entry.el, stack.children[index] ?? null)
    })

    // The notification that had the focus was replaced or is gone: the new one, else the one that took the place, else the one before.
    const same = focused >= 0 ? list.find((item) => item.id === order[focused]) : undefined
    if (focused >= 0 && (!same || replaced.has(same.id))) {
      const target = same ?? list[focused] ?? list[focused - 1]
      if (target) elements.get(target.id)?.el.querySelector<HTMLElement>('[data-part="dismiss"]')?.focus()
      else {
        const back = returnTo
        returnTo = null
        if (back?.isConnected) back.focus()
      }
    }
    const ids = new Set(list.map((item) => item.id))
    for (const id of announced.keys()) if (!ids.has(id)) announced.delete(id)
    for (const item of list) {
      if (announced.get(item.id) === item.content) continue
      announced.set(item.id, item.content)
      announce(item)
    }
    // A new element has not seen the pointer yet: it reports it when the pointer is over it.
    for (const id of replaced) queue.resume(id, 'pointer')
  })

  return {
    host,
    stop: () => {
      unsubscribe()
      stopFollowing()
      sayPolite.stop()
      sayAssertive.stop()
    },
  }
}

let current: ReturnType<typeof makeHost> | null = null
/** Build the host on the first call, and again when the page has dropped it. */
function ensureHost(): void {
  if (current?.host.isConnected) return
  current?.stop()
  current = makeHost(notificationQueue())
}

const toVariant = (type: NotificationType): ToastVariant => (type === 'default' ? 'info' : type)

const open =
  (type: NotificationType): NotificationMethod =>
  (config) => {
    ensureHost()
    const queue = notificationQueue()
    const id = queue.push({
      content: { type, title: String(config.message), description: config.description, placement: 'topRight' },
      // The queue's own variant only decides how the host announces it.
      variant: toVariant(type),
      duration: config.duration === null ? 0 : (config.duration ?? DEFAULT_DURATION),
      key: config.key,
    })
    return () => queue.dismiss(id)
  }

/**
 * Raise a notification from anywhere: `notify.success({ message, description, key, duration })`. Same call shape as
 * the 0.x `notification` (`open`, `success`, `error`, `warning`, `info`), `dismiss(key?)` instead of `close`
 * and `destroy`. Each call returns a function that closes its notification. A notification leaves after 4.5 seconds
 * unless `duration` says otherwise. The host builds itself on the first call: nothing to put on the page.
 */
export const notify: NotifyApi = {
  open: open('default'),
  success: open('success'),
  error: open('danger'),
  warning: open('warning'),
  info: open('info'),
  dismiss: (key) => (key === undefined ? notificationQueue().clear() : notificationQueue().dismiss(key)),
}

// Alpine calls a function that an expression returns: `notify.success()` returns the function that closes its
// notification, so `@click="$ispaNotify.success(...)"` would open it and close it at once. The magic therefore returns
// nothing; give the notification a `key` and call `$ispaNotify.dismiss(key)` to close it from an expression.
const quiet =
  (method: NotificationMethod) =>
  (config: NotificationConfig): void => {
    method(config)
  }

/** What `Alpine.magic('ispaNotify', () => notifyMagic)` returns: `$ispaNotify.success({ message, description, key })`. */
export const notifyMagic = {
  open: quiet(notify.open),
  success: quiet(notify.success),
  error: quiet(notify.error),
  warning: quiet(notify.warning),
  info: quiet(notify.info),
  dismiss: notify.dismiss,
}
