import { message, type MessageAction } from '@ispa-tech/element-react'

/**
 * What the application says after an action. One message at a time: the next one takes its place, so an old error does not
 * stand beside a success. A message leaves after some seconds (it waits while the pointer or the focus is on it) and when the
 * person goes to another screen; an error waits for one of the last two or to be closed.
 */
let close: (() => void) | undefined
let saidAt: string | undefined

export function clearMessage() {
  close?.()
  close = undefined
}

/** On a new screen: what was said on the last one goes, what was said about the way here stays. */
export function clearLastScreen() {
  if (saidAt !== location.pathname) clearMessage()
}
export function done(content: string, action?: MessageAction) {
  clearMessage()
  saidAt = location.pathname
  close = message.success({ content, action, duration: 4 })
}
export function problem(error: unknown) {
  clearMessage()
  saidAt = location.pathname
  close = message.error((error as Error).message)
}
