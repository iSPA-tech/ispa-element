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
  /** A push without a `key` whose `mergeKey` equals a toast here counts on that toast instead of adding one. */
  mergeKey?: string
  /** Called once when the toast leaves: dismissed, timed out, cleared or pushed out. Not called when it is replaced by key. */
  onClose?: () => void
}

/** `count` is set from the second merged push on. */
export type Toast<C = string> = ToastInput<C> & { id: string; paused: boolean; count?: number }

/** What keeps a toast on screen: the pointer over it (the default) or the focus inside it. */
export type ToastHold = 'pointer' | 'focus'

export type ToastQueue<C = string> = {
  /** Add a toast, or replace the one with the same key. Returns its id (the key when there is one). */
  push(toast: ToastInput<C>): string
  dismiss(id: string): void
  /** Change the limit. With `wait`, the newest toasts that nothing holds go back to wait, or waiting ones show. */
  setMax(max: number): void
  /** Remove every toast. */
  clear(): void
  /** Stop a toast's timer. `reason` says what holds it; the pointer and the focus hold it independently. */
  pause(id: string, reason?: ToastHold): void
  /** Drop one reason; with none left the timer restarts with the time that was left. */
  resume(id: string, reason?: ToastHold): void
  /** `fn` is called at once with the current list, then on every change. Returns the unsubscribe function. */
  subscribe(fn: (list: Toast<C>[]) => void): () => void
}

/**
 * Framework-free toast queue: order, replacement by key, a size limit and the timers.
 * Timers run only while something is subscribed, so a toast raised before the host is mounted waits for it.
 */
export function createToastQueue<C = string>(opts: { max?: number; wait?: boolean } = {}): ToastQueue<C> {
  let max = opts.max ?? 5
  let list: Toast<C>[] = []
  // With `wait`: the toasts over the limit, oldest first. They have no running timer.
  let waiting: Toast<C>[] = []
  let serial = 0
  const subscribers = new Set<(list: Toast<C>[]) => void>()
  // Per toast: the running timer (if any), when it started and how many milliseconds are left.
  const clocks = new Map<string, { timer: ReturnType<typeof setTimeout> | null; startedAt: number; left: number }>()

  // Per toast: what holds it. Kept when the toast is replaced by key, because the pointer or the focus is still there.
  const holds = new Map<string, Set<ToastHold>>()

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

  /** Show waiting toasts while there is room. */
  function fill() {
    while (waiting.length && list.length < max) {
      const next = waiting.shift()!
      list = [...list, next]
      start(next.id)
    }
  }

  function dismiss(id: string) {
    const toast = list.find((t) => t.id === id) ?? waiting.find((t) => t.id === id)
    if (!toast) return
    forget(id)
    holds.delete(id)
    const shown = list.includes(toast)
    list = list.filter((t) => t !== toast)
    waiting = waiting.filter((t) => t !== toast)
    if (shown) {
      fill()
      notify()
    }
    toast.onClose?.()
  }

  const clockFor = (id: string, duration: number) => {
    forget(id)
    clocks.set(id, { timer: null, startedAt: 0, left: duration * 1000 })
  }

  /** Count a repeated toast on the one already here, and give it its time again. */
  function merge(old: Toast<C>, input: ToastInput<C>, duration: number): string {
    const first = old.onClose
    const second = input.onClose
    const next: Toast<C> = {
      ...old,
      // One that stays until dismissed keeps staying.
      duration: old.duration && duration,
      count: (old.count ?? 1) + 1,
      onClose: first && second ? () => (first(), second()) : (first ?? second),
    }
    clockFor(old.id, next.duration)
    const shown = list.includes(old)
    list = list.map((t) => (t === old ? next : t))
    waiting = waiting.map((t) => (t === old ? next : t))
    if (shown) {
      start(old.id)
      notify()
    }
    return old.id
  }

  function hold(id: string, reason: ToastHold, on: boolean) {
    const toast = list.find((t) => t.id === id)
    if (!toast) return
    const reasons = holds.get(id) ?? new Set<ToastHold>()
    if (on) reasons.add(reason)
    else reasons.delete(reason)
    holds.set(id, reasons)
    const paused = reasons.size > 0
    if (toast.paused === paused) return
    list = list.map((t) => (t.id === id ? { ...t, paused } : t))
    if (paused) stop(id)
    else start(id)
    notify()
  }

  return {
    push(input) {
      const duration = input.action && input.duration > 0 ? Math.max(input.duration, TOAST_ACTION_MIN_SECONDS) : input.duration
      if (input.key === undefined && input.mergeKey !== undefined) {
        const same = [...list, ...waiting].find((t) => t.mergeKey === input.mergeKey)
        if (same) return merge(same, input, duration)
      }
      const id = input.key ?? `toast-${++serial}`
      const toast: Toast<C> = { ...input, duration, id, paused: (holds.get(id)?.size ?? 0) > 0 }
      clockFor(id, duration)
      const queued = waiting.findIndex((t) => t.id === id)
      if (queued >= 0 || (opts.wait && list.length >= max && !list.some((t) => t.id === id))) {
        if (queued >= 0) waiting = waiting.map((t, i) => (i === queued ? toast : t))
        else waiting = [...waiting, toast]
        return id
      }
      const at = list.findIndex((t) => t.id === id)
      if (at >= 0) list = list.map((t, i) => (i === at ? toast : t))
      else list = [...list, toast]
      // Over the limit: the oldest timed message goes first, then the oldest sticky one; an error goes last. The new one stays.
      const pushedOut: Toast<C>[] = []
      while (!opts.wait && list.length > max) {
        const old = list.filter((t) => t.id !== id)
        const out = old.find((t) => t.variant !== 'danger' && t.duration > 0) ?? old.find((t) => t.variant !== 'danger') ?? old[0] ?? list[0]!
        forget(out.id)
        holds.delete(out.id)
        pushedOut.push(out)
        list = list.filter((t) => t !== out)
      }
      start(id)
      notify()
      for (const old of pushedOut) old.onClose?.()
      return id
    },
    dismiss,
    setMax(next) {
      max = next
      if (!opts.wait) return
      const before = list
      while (list.length > max) {
        // Never take away the one under the pointer or holding the focus.
        const out = [...list].reverse().find((t) => !t.paused)
        if (!out) break
        stop(out.id)
        list = list.filter((t) => t !== out)
        waiting = [out, ...waiting]
      }
      fill()
      if (list !== before) notify()
    },
    clear() {
      const closed = [...list, ...waiting]
      for (const t of closed) forget(t.id)
      list = []
      waiting = []
      holds.clear()
      notify()
      for (const t of closed) t.onClose?.()
    },
    pause: (id, reason = 'pointer') => hold(id, reason, true),
    resume: (id, reason = 'pointer') => hold(id, reason, false),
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
