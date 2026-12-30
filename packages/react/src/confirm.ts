import type { ReactNode } from 'react'

export interface ConfirmConfig {
  title?: ReactNode
  content?: ReactNode
  okText?: ReactNode
  cancelText?: ReactNode
  /** `primary`, or `danger` for an action that destroys something: OK is red, and the focus starts on Cancel. */
  okType?: string
  okButtonProps?: { danger?: boolean; disabled?: boolean }
  /** OK was pressed. A returned promise keeps OK busy and the dialog open until it settles; when it rejects, the dialog stays and the page says why. */
  onOk?: () => unknown
  /** Cancel or Escape. */
  onCancel?: () => void
  /** `false` leaves Cancel out, for a message that is only to be acknowledged. */
  okCancel?: boolean
  /** The icon: `confirm`, `info`, `success`, `warning` or `error`. */
  type?: string
  /** A text that the person has to type before OK can be pressed. */
  confirmText?: string
}
export interface ConfirmHandle {
  /** Close the dialog without calling `onOk` or `onCancel`. */
  destroy: () => void
  /** Change the options of the open dialog. */
  update: (config: Partial<ConfirmConfig>) => void
}

/** `busy` while the promise of `onOk` runs; `failures` counts the times that it did not work. */
export interface ConfirmEntry {
  id: number
  config: ConfirmConfig
  busy: boolean
  failures: number
}

interface Store {
  /** The open dialogs, the one on top last. A new array with each change. */
  list: ConfirmEntry[]
  serial: number
  listeners: Set<() => void>
}

// One store for each page, on `globalThis`, as the queue of the messages.
const STORE = Symbol.for('ispa-element.react.confirm-store')
const store = (): Store => ((globalThis as { [STORE]?: Store })[STORE] ??= { list: [], serial: 0, listeners: new Set() })
const NONE: ConfirmEntry[] = []

function set(list: ConfirmEntry[]) {
  store().list = list
  for (const listener of store().listeners) listener()
}
const change = (id: number, next: (entry: ConfirmEntry) => ConfirmEntry) => set(store().list.map((entry) => (entry.id === id ? next(entry) : entry)))
const remove = (id: number) => set(store().list.filter((entry) => entry.id !== id))

export const subscribe = (listener: () => void): (() => void) => {
  store().listeners.add(listener)
  return () => void store().listeners.delete(listener)
}
export const openDialogs = (): ConfirmEntry[] => store().list
export const noDialogs = (): ConfirmEntry[] => NONE

/** What is known of a dialog now, and not when it was drawn: two presses can come before the next drawing. */
const now = (id: number) => store().list.find((entry) => entry.id === id)

export async function answerOk(id: number): Promise<void> {
  const entry = now(id)
  if (!entry || entry.busy) return
  try {
    const result = entry.config.onOk?.()
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      change(id, (one) => ({ ...one, busy: true }))
      await result
    }
    remove(id)
  } catch {
    // The page shows its own error, and the person can try again or cancel. Nothing is reported as unhandled.
    change(id, (one) => ({ ...one, busy: false, failures: one.failures + 1 }))
  }
}

export function answerCancel(id: number): void {
  const entry = now(id)
  // While OK works the outcome is not known: closing now would look like a cancel that did not happen.
  if (!entry || entry.busy) return
  remove(id)
  entry.config.onCancel?.()
}

/**
 * Ask for a confirmation from anywhere in the browser: `confirm({ title: 'Delete this post?', okType: 'danger', onOk: () => remove(id) })`. It needs
 * one `<IConfirm />` in the application, and a dialog that is raised before that opens when it is there. On a server it does nothing.
 */
export function confirm(config: ConfirmConfig): ConfirmHandle {
  // As for the messages: a server renders for many people.
  if (typeof document === 'undefined') return { destroy() {}, update() {} }
  const id = ++store().serial
  set([...store().list, { id, config, busy: false, failures: 0 }])
  return {
    destroy: () => remove(id),
    update: (next) => change(id, (entry) => ({ ...entry, config: { ...entry.config, ...next } })),
  }
}
