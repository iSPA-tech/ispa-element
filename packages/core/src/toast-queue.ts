export type ToastVariant = 'info' | 'success' | 'warning' | 'danger' | 'loading'

/** A text button on a toast. `onClick` runs in code; `event` is the name of a `CustomEvent` dispatched on `window`, for callers that cannot pass a function. */
export type ToastAction = { label: string; onClick?: () => void; event?: string }

/** Seconds a toast with an action stays at least, so there is time to reach the button. A sticky toast (0) stays sticky. */
export const TOAST_ACTION_MIN_SECONDS = 10

export type ToastInput<C = string> = {
  content: C
  variant: ToastVariant
  /** Seconds on screen; 0 keeps the toast until it is dismissed. */
  duration: number
  /** A text button shown before the dismiss button. Activating it runs the action (see `runToastAction`) and dismisses the toast. */
  action?: ToastAction
  /** Pushing a key that is already in the queue replaces that toast in place. */
  key?: string
  /** Called once when the toast leaves: dismissed, timed out, cleared or pushed out. Not called when it is replaced by key. */
  onClose?: () => void
}

export type Toast<C = string> = ToastInput<C> & { id: string; paused: boolean }

export type ToastQueue<C = string> = {
  /** Add a toast, or replace the one with the same key. Returns its id (the key when there is one). */
  push(toast: ToastInput<C>): string
  dismiss(id: string): void
  /** Remove every toast. */
  clear(): void
  /** Stop a toast's timer (pointer over it, focus inside it). */
  pause(id: string): void
  /** Restart the timer with the time that was left. */
  resume(id: string): void
  /** `fn` is called at once with the current list, then on every change. Returns the unsubscribe function. */
  subscribe(fn: (list: Toast<C>[]) => void): () => void
}

/**
 * Framework-free toast queue: order, replacement by key, a size limit and the timers.
 * Timers run only while something is subscribed, so a toast raised before the host is mounted waits for it.
 */
export function createToastQueue<C = string>(opts: { max?: number } = {}): ToastQueue<C> {
  const max = opts.max ?? 5
  let list: Toast<C>[] = []
  let serial = 0
  const subscribers = new Set<(list: Toast<C>[]) => void>()
  // Per toast: the running timer (if any), when it started and how many milliseconds are left.
  const clocks = new Map<string, { timer: ReturnType<typeof setTimeout> | null; startedAt: number; left: number }>()

  const notify = () => {
    for (const fn of subscribers) fn([...list])
  }

  function stop(id: string) {
    const clock = clocks.get(id)
    if (!clock?.timer) return
    clearTimeout(clock.timer)
    clock.timer = null
    clock.left = Math.max(0, clock.left - (Date.now() - clock.startedAt))
  }
  function start(id: string) {
    const clock = clocks.get(id)
    const toast = list.find((t) => t.id === id)
    // Sticky, paused, already running, or nobody is looking yet.
    if (!clock || !toast || clock.timer || toast.paused || toast.duration <= 0 || !subscribers.size) return
    clock.startedAt = Date.now()
    clock.timer = setTimeout(() => dismiss(id), clock.left)
  }
  function forget(id: string) {
    const clock = clocks.get(id)
    if (clock?.timer) clearTimeout(clock.timer)
    clocks.delete(id)
  }

  function dismiss(id: string) {
    const toast = list.find((t) => t.id === id)
    if (!toast) return
    forget(id)
    list = list.filter((t) => t.id !== id)
    notify()
    toast.onClose?.()
  }

  function setPaused(id: string, paused: boolean) {
    const toast = list.find((t) => t.id === id)
    if (!toast || toast.paused === paused) return
    list = list.map((t) => (t.id === id ? { ...t, paused } : t))
    if (paused) stop(id)
    else start(id)
    notify()
  }

  return {
    push(input) {
      const id = input.key ?? `toast-${++serial}`
      const duration = input.action && input.duration > 0 ? Math.max(input.duration, TOAST_ACTION_MIN_SECONDS) : input.duration
      const toast: Toast<C> = { ...input, duration, id, paused: false }
      forget(id)
      clocks.set(id, { timer: null, startedAt: 0, left: duration * 1000 })
      const at = list.findIndex((t) => t.id === id)
      if (at >= 0) list = list.map((t, i) => (i === at ? toast : t))
      else list = [...list, toast]
      // Over the limit: the oldest go first.
      const pushedOut: Toast<C>[] = []
      while (list.length > max) {
        forget(list[0]!.id)
        pushedOut.push(list[0]!)
        list = list.slice(1)
      }
      start(id)
      notify()
      for (const old of pushedOut) old.onClose?.()
      return id
    },
    dismiss,
    clear() {
      const closed = list
      for (const t of list) forget(t.id)
      list = []
      notify()
      for (const t of closed) t.onClose?.()
    },
    pause: (id) => setPaused(id, true),
    resume: (id) => setPaused(id, false),
    subscribe(fn) {
      subscribers.add(fn)
      fn([...list])
      // The first listener starts every timer that was waiting.
      for (const t of list) start(t.id)
      return () => {
        subscribers.delete(fn)
      }
    },
  }
}

/** Run a toast action: its `onClick`, then its `event` on `target` (default `window`). */
export function runToastAction(action: ToastAction, target: EventTarget = globalThis): void {
  action.onClick?.()
  if (action.event) target.dispatchEvent(new CustomEvent(action.event))
}
