import { createToastQueue, type ToastQueue } from '@ispa-tech/element-core'
import type { VNode } from 'vue'
import type { ToastContent } from './toast'

export type NotificationPlacement = 'top' | 'topLeft' | 'topRight' | 'bottom' | 'bottomLeft' | 'bottomRight'
export type NotificationType = 'default' | 'info' | 'success' | 'warning' | 'danger'

/** The 0.x object of a notification call. */
export type NotificationConfig = {
  /** The title. */
  message: ToastContent
  description?: ToastContent
  /** Seconds on screen, default 4.5 (an error stays); 0 or null keeps the notification until it is closed. */
  duration?: number | null
  /** A second call with the same key replaces the notification in place. */
  key?: string
  placement?: NotificationPlacement
  /** An action under the description. */
  btn?: ToastContent | (() => VNode)
  onClose?: () => void
  /** `false` keeps a repeated notification as its own instead of counting it on the first. */
  merge?: boolean
}
export type NotificationMethod = (config: NotificationConfig) => void
export type NotificationApi = {
  open: NotificationMethod
  success: NotificationMethod
  error: NotificationMethod
  warning: NotificationMethod
  info: NotificationMethod
  /** Close the notification with this key. */
  close: (key: string) => void
  /** Close every notification (or the one with this key). */
  destroy: (key?: string) => void
}

/** What the host renders for one notification. */
export type NotificationContent = {
  type: NotificationType
  title: ToastContent
  description?: ToastContent
  placement: NotificationPlacement
  btn?: ToastContent | (() => VNode)
}

const DEFAULT_DURATION = 4.5
/** Notifications on screen at once, from 640px up and below it. */
export const NOTIFICATION_MAX = 5
export const NOTIFICATION_MAX_NARROW = 3

// Only plain text is compared; one with an action stands for its own task.
function mergeKeyOf(type: NotificationType, { message, description = '', btn, merge }: NotificationConfig) {
  return merge !== false && !btn && typeof message === 'string' && typeof description === 'string' ? JSON.stringify([type, message, description]) : undefined
}
// One queue per page, on globalThis under a registered symbol: it survives hot module replacement and is shared
// if the package is ever loaded twice (see toast.ts).
const QUEUE = Symbol.for('ispa-element.notification-queue')

/** The page's notification queue. `i-notification` subscribes to it; `notification` pushes to it. */
export function notificationQueue(): ToastQueue<NotificationContent> {
  const store = globalThis as { [QUEUE]?: ToastQueue<NotificationContent> }
  return (store[QUEUE] ??= createToastQueue<NotificationContent>({ max: NOTIFICATION_MAX, wait: true }))
}

const open =
  (type: NotificationType): NotificationMethod =>
  (config) => {
    notificationQueue().push({
      content: { type, title: config.message, description: config.description, placement: config.placement ?? 'topRight', btn: config.btn },
      // The queue's own variant only decides how the host announces it.
      variant: type === 'default' ? 'info' : type,
      duration: config.duration === null ? 0 : (config.duration ?? (type === 'danger' ? 0 : DEFAULT_DURATION)),
      key: config.key,
      mergeKey: mergeKeyOf(type, config),
      onClose: config.onClose,
    })
  }

/**
 * Raise a notification from anywhere. Same call signatures as the 0.x `notification`:
 * `open|success|error|warning|info({ message, description, duration, key, placement, btn, onClose })`,
 * `close(key)` and `destroy()`. Needs one `<i-notification />` in the application.
 */
export const notification: NotificationApi = {
  open: open('default'),
  success: open('success'),
  error: open('danger'),
  warning: open('warning'),
  info: open('info'),
  close: (key) => notificationQueue().dismiss(key),
  destroy: (key) => (key === undefined ? notificationQueue().clear() : notificationQueue().dismiss(key)),
}
