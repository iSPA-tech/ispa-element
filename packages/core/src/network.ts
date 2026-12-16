/**
 * Report whether the browser is online. `onChange` is called once at once with `navigator.onLine`, then on every
 * `online` and `offline` event of the window. Returns the cleanup.
 */
export function watchNetwork(onChange: (online: boolean) => void): () => void {
  const up = () => onChange(true)
  const down = () => onChange(false)
  onChange(navigator.onLine !== false)
  window.addEventListener('online', up)
  window.addEventListener('offline', down)
  return () => {
    window.removeEventListener('online', up)
    window.removeEventListener('offline', down)
  }
}

export type NetworkNotice = 'online' | 'offline' | 'restored'

/**
 * The state a connection notice shows: `offline` while the browser is offline, `restored` for `restoredMs` after
 * it comes back (default 3 seconds), `online` otherwise. A page that starts online, and an `online` event that never
 * followed an `offline` one, stay `online`. Returns the cleanup, which also clears the timer.
 */
export function networkNotice(onChange: (state: NetworkNotice) => void, restoredMs = 3000): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null
  let wasOffline = false
  let last: NetworkNotice | null = null
  const emit = (state: NetworkNotice) => {
    if (state === last) return
    last = state
    onChange(state)
  }
  const clear = () => {
    if (timer) clearTimeout(timer)
    timer = null
  }
  const stop = watchNetwork((online) => {
    clear()
    if (!online) {
      wasOffline = true
      emit('offline')
    } else if (wasOffline) {
      wasOffline = false
      emit('restored')
      timer = setTimeout(() => emit('online'), restoredMs)
    } else {
      emit('online')
    }
  })
  return () => {
    clear()
    stop()
  }
}
