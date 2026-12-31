import { message, type MessageConfig } from '@ispa-tech/element-vue'

/**
 * What the application says after an action. One message at a time: the next one takes its place, so an old error does not
 * stand beside a success and a pile of returns does not cover the list. A message leaves after some seconds (it waits while
 * the pointer or the focus is on it) and when the person goes to another screen; an error waits for one of the last two
 * or to be closed. The library keeps a message with an action for at least 10 seconds.
 */
let close: (() => void) | undefined

export function clearMessage() {
  close?.()
  close = undefined
}
export function done(content: string, action?: MessageConfig['action']) {
  clearMessage()
  close = message.success({ content, action, duration: 4 })
}
export function problem(error: unknown) {
  clearMessage()
  close = message.error((error as Error).message)
}
