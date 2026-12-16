import { CLOSE_ICON, STATUS_ICONS, createToastQueue, runToastAction, type Toast, type ToastAction, type ToastQueue, type ToastVariant } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

/** The object form of a toast call. */
export type ToastConfig = {
  content: string
  duration?: number
  key?: string
  /** A text button. From Blade only `label` and `event` can be set: `event` is dispatched on `window`. */
  action?: ToastAction
}
export type ToastMethod = (content: string | ToastConfig, duration?: number) => () => void
export type ToastApi = {
  success: ToastMethod
  error: ToastMethod
  warning: ToastMethod
  info: ToastMethod
  loading: ToastMethod
  /** Close the toast with this key, or every toast. */
  destroy: (key?: string) => void
}

// One queue per page, under the same registered symbol as the Vue adapter: a page that loads both adapters has
// one stack of messages.
const QUEUE = Symbol.for('ispa-element.toast-queue')

/** The page's toast queue. The `ispaToast` host subscribes to it; `toast` pushes to it. */
export function toastQueue(): ToastQueue<string> {
  const store = globalThis as { [QUEUE]?: ToastQueue<string> }
  return (store[QUEUE] ??= createToastQueue<string>())
}

const open =
  (variant: ToastVariant): ToastMethod =>
  (content, duration = 3) => {
    const config = typeof content === 'object' ? content : { content, duration }
    const id = toastQueue().push({ content: String(config.content), variant, duration: config.duration ?? duration, key: config.key, action: config.action })
    return () => toastQueue().dismiss(id)
  }

/**
 * Raise a toast from anywhere: `toast.success('Saved')`, `(content, duration = 3)` with the duration in seconds
 * (0 keeps the toast), or `({ content, duration, key, action })`. Each call returns a function that closes its toast.
 * Also available in Alpine expressions as `$ispaToast`. Needs one `ispaToast` host on the page.
 */
export const toast: ToastApi = {
  success: open('success'),
  error: open('danger'),
  warning: open('warning'),
  info: open('info'),
  loading: open('loading'),
  destroy: (key) => (key === undefined ? toastQueue().clear() : toastQueue().dismiss(key)),
}

const SWIPE_DISMISS = 80

type State = { list: Toast<string>[]; polite: string; assertive: string }

/**
 * `x-data="ispaToast()"` on the host that lists the page's toasts (`x-for="item in list"`). Mirrors `i-toast`:
 * two live regions announce each message once, the timer of a message stops while the pointer or the focus is on
 * it, Escape and a swipe to the right dismiss it, and the focus moves on when the focused message leaves.
 */
export function ispaToast() {
  const queue = toastQueue()
  let host: HTMLElement | null = null
  let unsubscribe: (() => void) | null = null
  // Where the focus was before it entered the stack.
  let returnTo: HTMLElement | null = null
  // What has been announced, by toast id, so a message is announced once and again only when it is replaced.
  const announced = new Map<string, string>()
  const drags = new WeakMap<EventTarget, { start: number; dx: number }>()

  const items = () => Array.from(host?.querySelectorAll<HTMLElement>('[data-part="toast"]') ?? [])

  return {
    list: [] as Toast<string>[],
    polite: '',
    assertive: '',

    init(this: Magics & State) {
      host = this.$el
      unsubscribe = queue.subscribe((next) => {
        // Read before the list changes: the message that holds the focus and is about to leave.
        const active = host?.ownerDocument.activeElement ?? null
        const at = items().findIndex((el) => el.contains(active))
        const leaving = at >= 0 && !next.some((t) => t.id === this.list[at]?.id) ? at : -1
        this.list = next
        if (leaving >= 0) {
          void this.$nextTick(() => {
            // The message that took the place, else the one before, else where the focus came from.
            const target = next[leaving] ?? next[leaving - 1]
            if (target) {
              // Matched by dataset, not by a selector: an id is a caller's key and may hold any character.
              items().find((el) => el.dataset.id === target.id)?.querySelector<HTMLElement>('[data-part="dismiss"]')?.focus()
              return
            }
            const back = returnTo
            returnTo = null
            if (back?.isConnected) back.focus()
          })
        }
        const ids = new Set(next.map((t) => t.id))
        for (const id of announced.keys()) if (!ids.has(id)) announced.delete(id)
        for (const item of next) {
          if (announced.get(item.id) === item.content) continue
          announced.set(item.id, item.content)
          const region = item.variant === 'danger' ? 'assertive' : 'polite'
          if (this[region] === item.content) {
            // The same words again: empty the region first, or nothing is announced.
            this[region] = ''
            void this.$nextTick(() => {
              this[region] = item.content
            })
          } else this[region] = item.content
        }
      })
    },

    destroy() {
      unsubscribe?.()
      unsubscribe = null
      host = returnTo = null
    },

    /** Path of the status icon for a variant (20 by 20 view box, fill-rule and clip-rule "evenodd"). */
    icon: (variant: string) => STATUS_ICONS[variant] ?? STATUS_ICONS.default!,
    closeIcon: CLOSE_ICON,
    dismiss: (id: string) => queue.dismiss(id),
    /** The action button: run the action (its `onClick`, then its `event` on `window`), then dismiss. */
    act(item: Toast<string>) {
      if (item.action) runToastAction(item.action)
      queue.dismiss(item.id)
    },
    pause: (id: string) => queue.pause(id),
    resume: (id: string) => queue.resume(id),

    onFocusIn(event: FocusEvent) {
      const from = event.relatedTarget
      if (from instanceof HTMLElement && host && !host.contains(from)) returnTo = from
    },

    // Swipe right to dismiss, touch only. The drag is written straight to the element.
    onPointerDown(event: PointerEvent) {
      if (event.pointerType !== 'touch' || !event.currentTarget) return
      drags.set(event.currentTarget, { start: event.clientX, dx: 0 })
    },
    onPointerMove(event: PointerEvent) {
      const drag = event.currentTarget && drags.get(event.currentTarget)
      if (!drag) return
      drag.dx = Math.max(0, event.clientX - drag.start)
      ;(event.currentTarget as HTMLElement).style.setProperty('--dx', `${drag.dx}px`)
    },
    onPointerEnd(event: PointerEvent, id: string) {
      const el = event.currentTarget as HTMLElement | null
      const drag = el && drags.get(el)
      if (!el || !drag) return
      drags.delete(el)
      if (event.type === 'pointerup' && drag.dx > SWIPE_DISMISS) queue.dismiss(id)
      else el.style.setProperty('--dx', '0px')
    },
  }
}
