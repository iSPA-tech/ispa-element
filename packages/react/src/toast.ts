import { createToastQueue, type ToastAction, type ToastQueue, type ToastVariant } from '@ispa-tech/element-core'
import type { ReactNode } from 'react'

/** A text button on a message: `onClick` runs in code, `event` is the name of a `CustomEvent` sent to `window`. */
export type MessageAction = ToastAction
export interface MessageConfig {
  content: ReactNode
  /** Seconds on screen. 0 keeps the message until it is dismissed. 3 when left out, and 0 for an error. */
  duration?: number
  /** A message with a key that is here already takes the place of that one. */
  key?: string
  /** The message has left. */
  onClose?: () => void
  /** The message then stays at least 10 seconds. */
  action?: MessageAction
  /** `false` keeps a repeated message as its own instead of counting it on the first. */
  merge?: boolean
}
/** `(content, duration, onClose)` or one object. The callback may also be the second argument. Returns the function that closes the message. */
export type MessageMethod = (content: ReactNode | MessageConfig, duration?: number | (() => void), onClose?: () => void) => () => void
export interface MessageApi {
  success: MessageMethod
  error: MessageMethod
  warning: MessageMethod
  info: MessageMethod
  /** Give it a `duration` of 0, and close it or replace it by its `key` when the work is done. */
  loading: MessageMethod
  /** Close the message with this key, or every message. */
  destroy: (key?: string) => void
}

/** Messages on screen at once, from 640px up and below it. */
const MAX = 3
const MAX_NARROW = 2

// One queue for each page, on `globalThis`, so that it outlives hot module replacement and is shared when the package is loaded twice. It is not
// the queue of Vue: the content of a message is drawn by React.
const QUEUE = Symbol.for('ispa-element.react.toast-queue')
export function toastQueue(): ToastQueue<ReactNode> {
  const store = globalThis as { [QUEUE]?: ToastQueue<ReactNode> }
  return (store[QUEUE] ??= createToastQueue<ReactNode>({ max: MAX, wait: true }))
}

/** Keep the limit of the queue in step with the width of the window. Returns the function that stops it. */
export function followScreenLimit(queue: ToastQueue<ReactNode>): () => void {
  const query = window.matchMedia?.('(max-width: 639.9px)')
  const apply = () => queue.setMax(query?.matches ? MAX_NARROW : MAX)
  apply()
  query?.addEventListener('change', apply)
  return () => query?.removeEventListener('change', apply)
}

const isConfig = (value: ReactNode | MessageConfig): value is MessageConfig => typeof value === 'object' && value !== null && Object.hasOwn(value, 'content')

const open =
  (variant: ToastVariant): MessageMethod =>
  (given, duration, onClose) => {
    // A server renders for many people, and the queue of its process would be theirs together.
    if (typeof document === 'undefined') return () => {}
    const config: MessageConfig = isConfig(given) ? given : { content: given }
    const { content, key, action } = config
    // An error stays until it is dismissed: it must not be gone before it is read.
    const seconds = config.duration ?? (typeof duration === 'number' ? duration : variant === 'danger' ? 0 : 3)
    // Only plain text is compared. A loading message or one with a button stands for its own task, so it is never counted on another.
    const mergeKey = config.merge !== false && !action && variant !== 'loading' && typeof content === 'string' ? JSON.stringify([variant, content]) : undefined
    const id = toastQueue().push({ content, variant, duration: seconds, key, mergeKey, action, onClose: config.onClose ?? (typeof duration === 'function' ? duration : onClose) })
    return () => toastQueue().dismiss(id)
  }

/**
 * Raise a short message from anywhere in the browser: `message.success('Saved')`. It needs one `<IToast />` in the application, and a message that is
 * raised before that waits for it. On a server it does nothing.
 */
export const message: MessageApi = {
  success: open('success'),
  error: open('danger'),
  warning: open('warning'),
  info: open('info'),
  loading: open('loading'),
  destroy: (key) => {
    if (typeof document === 'undefined') return
    if (key === undefined) toastQueue().clear()
    else toastQueue().dismiss(key)
  },
}

/** `message` for code that prefers a hook. It is the same object every time, so it may be left out of a list of dependencies. */
export const useToast = (): MessageApi => message
