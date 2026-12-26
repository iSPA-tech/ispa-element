import { createToastQueue, type ToastAction, type ToastQueue, type ToastVariant } from '@ispa-tech/element-core'
import { isVNode, type VNode } from 'vue'

/** Text, or a VNode when the message needs a link or a button. */
export type ToastContent = string | VNode
/** The 0.x object form of a message call. */
/** A text button on a message: `onClick` runs in code, `event` is dispatched on `window`. See the toast contract. */
export type MessageAction = ToastAction
export type MessageConfig = { content: ToastContent; duration?: number; key?: string; onClose?: () => void; action?: MessageAction }
/** `(content, duration = 3 (0 for `error`), onClose?)`; `onClose` may also be the second argument, as in 0.x. */
export type MessageMethod = (content: ToastContent | MessageConfig, duration?: number | (() => void), onClose?: () => void) => () => void
export type MessageApi = {
  success: MessageMethod
  error: MessageMethod
  warning: MessageMethod
  info: MessageMethod
  loading: MessageMethod
  /** Close the message with this key, or every message. */
  destroy: (key?: string) => void
}

// One queue per page. It lives on globalThis under a registered symbol, so it survives hot module replacement
// (a reloaded module would otherwise start an empty queue that the mounted host does not listen to) and is
// shared if the package is ever loaded twice.
const QUEUE = Symbol.for('ispa-element.toast-queue')

/** The page's toast queue. `i-toast` subscribes to it; `message` pushes to it. */
export function toastQueue(): ToastQueue<ToastContent> {
  const store = globalThis as { [QUEUE]?: ToastQueue<ToastContent> }
  return (store[QUEUE] ??= createToastQueue<ToastContent>())
}

const isConfig = (value: ToastContent | MessageConfig): value is MessageConfig =>
  typeof value === 'object' && value !== null && !isVNode(value)

const open =
  (variant: ToastVariant): MessageMethod =>
  (content, duration, onClose) => {
    // `message.success(content, onClose)`: the second argument is the callback and the duration is the default.
    const callback = typeof duration === 'function' ? duration : onClose
    // An error stays until it is dismissed: it must not be gone before it is read.
    const seconds = typeof duration === 'number' ? duration : variant === 'danger' ? 0 : 3
    const config: MessageConfig = isConfig(content) ? content : { content }
    const id = toastQueue().push({ content: config.content, variant, duration: config.duration ?? seconds, key: config.key, onClose: config.onClose ?? callback, action: config.action })
    return () => toastQueue().dismiss(id)
  }

/**
 * Raise a toast from anywhere. Same call signatures as the 0.x `message`: `(content, duration, onClose?)`
 * with the duration in seconds (0 keeps the message; the default is 3, and 0 for `error`), or `({ content, duration, key, onClose })`. Each call returns a
 * function that closes its message. Needs one `<i-toast />` in the application.
 */
export const message: MessageApi = {
  success: open('success'),
  error: open('danger'),
  warning: open('warning'),
  info: open('info'),
  loading: open('loading'),
  destroy: (key) => (key === undefined ? toastQueue().clear() : toastQueue().dismiss(key)),
}

/** Composable form of `message`, for code that prefers one. */
export const useToast = (): MessageApi => message
