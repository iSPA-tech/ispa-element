import type { ToastVariant } from '@ispa-tech/element-core/toast-queue'
import type { ReactNode } from 'react'
import { queue, ToastHost, type ToastInsets, type ToastPosition } from '../foundation/toast-host'

/** Text, or a node when the message needs more than text. A screen reader is told the text. */
export type ToastContent = ReactNode
/** A text button on a toast. Pressing it runs `onPress` and dismisses the toast. */
export interface MessageAction {
  label: string
  onPress?: () => void
}
export interface MessageConfig {
  content: ToastContent
  /** Seconds; 0 keeps the toast. */
  duration?: number
  /** A key that is on screen already replaces that toast in its place. */
  key?: string
  onClose?: () => void
  action?: MessageAction
}
/** `(content, duration = 3, onClose?)`; `onClose` may also be the second argument. Returns the function that closes the toast. */
export type MessageMethod = (content: ToastContent | MessageConfig, duration?: number | (() => void), onClose?: () => void) => () => void
export interface ToastPromiseTexts<T> {
  loading: ToastContent
  success: ToastContent | ((value: T) => ToastContent)
  error: ToastContent | ((error: unknown) => ToastContent)
}
export interface ToastApi {
  success: MessageMethod
  error: MessageMethod
  warning: MessageMethod
  info: MessageMethod
  loading: MessageMethod
  /** Shows `loading` while the promise runs and then what came of it. It gives the promise back. */
  promise: <T>(promise: Promise<T>, texts: ToastPromiseTexts<T>) => Promise<T>
  /** Closes the toast with this key, or every toast. */
  destroy: (key?: string) => void
}

const isConfig = (value: ToastContent | MessageConfig): value is MessageConfig => typeof value === 'object' && value !== null && 'content' in value

const open =
  (variant: ToastVariant): MessageMethod =>
  (content, duration, onClose) => {
    const config: MessageConfig = isConfig(content) ? content : { content }
    const id = queue.push({
      content: config.content,
      variant,
      duration: config.duration ?? (typeof duration === 'number' ? duration : 3),
      key: config.key,
      onClose: config.onClose ?? (typeof duration === 'function' ? duration : onClose),
      action: config.action && { label: config.action.label, onClick: config.action.onPress },
    })
    return () => queue.dismiss(id)
  }

/**
 * Raises a short message that leaves by itself, from anywhere. It needs one `IToaster` in the app.
 *
 * Contract: packages/contracts/components/toast.md
 */
export const toast: ToastApi = {
  success: open('success'),
  error: open('danger'),
  warning: open('warning'),
  info: open('info'),
  loading: open('loading'),
  promise: <T,>(promise: Promise<T>, { loading, success, error }: ToastPromiseTexts<T>) => {
    const id = queue.push({ content: loading, variant: 'loading', duration: 0 })
    const settle = (variant: ToastVariant, content: ToastContent) => void queue.push({ key: id, variant, content, duration: 3 })
    promise.then(
      (value) => settle('success', typeof success === 'function' ? success(value) : success),
      (problem) => settle('danger', typeof error === 'function' ? error(problem) : error),
    )
    return promise
  },
  destroy: (key) => (key === undefined ? queue.clear() : queue.dismiss(key)),
}

export interface IToasterProps {
  /** The edge the toasts stand at. */
  position?: ToastPosition
  /** Kept free inside the safe area, such as the height of a tab bar that the toasts must not cover. An open dialog covers the bar, so there it does not count. */
  insets?: ToastInsets
  /** The app, or nothing when the toaster stands beside it. */
  children?: ReactNode
}

/** Draws the toasts of `toast`, at most five, over the view it stands in and over open dialogs and sheets. */
export function IToaster({ position = 'bottom', insets, children }: IToasterProps) {
  return (
    <>
      {children}
      <ToastHost root position={position} insets={insets} />
    </>
  )
}
