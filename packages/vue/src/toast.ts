import { createToastQueue, type ToastQueue, type ToastVariant } from '@ispa-tech/element-core'
import { isVNode, type VNode } from 'vue'

/** Text, or a VNode when the message needs a link or a button. */
export type ToastContent = string | VNode
/** The ant-design-vue object form of a message call. */
export type MessageConfig = { content: ToastContent; duration?: number; key?: string }
export type MessageMethod = (content: ToastContent | MessageConfig, duration?: number) => () => void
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
  (content, duration = 3) => {
    const config = isConfig(content) ? content : { content, duration }
    const id = toastQueue().push({ content: config.content, variant, duration: config.duration ?? duration, key: config.key })
    return () => toastQueue().dismiss(id)
  }

/**
 * Raise a toast from anywhere. Same call signatures as ant-design-vue's `message`: `(content, duration = 3)`
 * with the duration in seconds (0 keeps the message), or `({ content, duration, key })`. Each call returns a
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
