import { nextTick, type VNode } from 'vue'

type Content = string | VNode

/** The options of the 0.x `Modal.confirm` that the element dialog supports. */
export type ConfirmConfig = {
  title?: Content
  content?: Content
  okText?: string
  cancelText?: string
  /** `primary` (default) or `danger`. */
  okType?: string
  okButtonProps?: { danger?: boolean; disabled?: boolean }
  /** Called on OK. A returned promise keeps the OK button loading; a rejection keeps the dialog open. */
  onOk?: () => unknown
  /** Called on Cancel and on Escape. */
  onCancel?: () => void
  /**
   * Called once after the dialog has closed, whatever closed it: OK, Cancel, Escape or `destroy()`. The page can take the focus then, so
   * this is where to move it when the control that opened the dialog is gone. With another dialog still open it waits for that one.
   */
  afterClose?: () => void
  /** False leaves the Cancel button out: a message to acknowledge. `Modal.info|success|warning|error` set it. */
  okCancel?: boolean
  /** The icon: `confirm` (default), `info`, `success`, `warning` or `error`. */
  type?: string
  /** A text the person must type before OK is enabled (after trimming both ends), for an action that cannot be undone. */
  confirmText?: string
}
export type ConfirmHandle = {
  /** Close the dialog without calling `onOk` or `onCancel`. */
  destroy: () => void
  /** Change the options of the open dialog. */
  update: (config: Partial<ConfirmConfig>) => void
}
export type ConfirmEntry = { id: number; config: ConfirmConfig }
export type ConfirmStore = {
  /** Open dialogs, oldest first. The host shows the last one. */
  list: ConfirmEntry[]
  remove: (id: number) => void
  /** `fn` is called at once with the current list, then on every change. Returns the unsubscribe function. */
  subscribe: (fn: (list: ConfirmEntry[]) => void) => () => void
}

// One store per page, on globalThis under a registered symbol (see toast.ts).
const STORE = Symbol.for('ispa-element.confirm-store')

/** `closed`: the dialogs that left the list and whose `afterClose` has not run yet. */
type Internal = ConfirmStore & { serial: number; closed: ConfirmEntry[]; subscribers: Set<(list: ConfirmEntry[]) => void>; notify: () => void }

/** Here and not in the host, because a dialog can end while no host is mounted, and a page can have two. */
function runAfterClose(state: Internal) {
  // While a dialog is open the page behind it cannot take the focus. A call can also open the next one.
  while (state.closed.length && !state.list.length) {
    try {
      state.closed.shift()!.config.afterClose?.()
    } catch (error) {
      reportError(error)
    }
  }
}

function store(): Internal {
  const host = globalThis as { [STORE]?: Internal }
  if (!host[STORE]) {
    const state: Internal = {
      list: [],
      serial: 0,
      closed: [],
      subscribers: new Set(),
      notify: () => {
        for (const fn of state.subscribers) fn([...state.list])
      },
      remove: (id) => {
        const gone = state.list.find((entry) => entry.id === id)
        if (!gone) return
        state.list = state.list.filter((entry) => entry !== gone)
        state.closed.push(gone)
        state.notify()
        // After the host has closed its dialog and given the focus back.
        void nextTick(() => runAfterClose(state))
      },
      subscribe: (fn) => {
        state.subscribers.add(fn)
        fn([...state.list])
        return () => {
          state.subscribers.delete(fn)
        }
      },
    }
    host[STORE] = state
  }
  return host[STORE]
}

/** The page's confirm dialogs. `i-confirm` subscribes to it; `confirm` adds to it. */
export const confirmStore = (): ConfirmStore => store()

/**
 * Ask for a confirmation from anywhere. Same options as the 0.x `Modal.confirm`:
 * `{ title, content, okText, cancelText, okType, okButtonProps, onOk, onCancel, afterClose }`. Returns `{ destroy, update }`.
 * Needs one `<i-confirm />` in the application; a dialog raised before it is mounted opens when it appears.
 */
export function confirm(config: ConfirmConfig): ConfirmHandle {
  const state = store()
  const id = ++state.serial
  state.list = [...state.list, { id, config }]
  state.notify()
  return {
    destroy: () => state.remove(id),
    update: (next) => {
      state.list = state.list.map((entry) => (entry.id === id ? { id, config: { ...entry.config, ...next } } : entry))
      state.notify()
    },
  }
}

/** A message to acknowledge: the dialog of `confirm` with its icon and one button. */
const acknowledge = (type: string) => (config: ConfirmConfig) => confirm({ ...config, type, okCancel: false })

/**
 * `Modal.confirm(...)` and the one-button `Modal.info|success|warning|error(...)` call sites of 0.x
 * keep working with only the import changed.
 */
export const Modal = { confirm, info: acknowledge('info'), success: acknowledge('success'), warning: acknowledge('warning'), error: acknowledge('error') }
