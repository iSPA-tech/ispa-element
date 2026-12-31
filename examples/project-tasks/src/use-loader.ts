import { useCallback, useEffect, useRef, useState } from 'react'
import { STORAGE_KEY } from './data/store'
import { useToday } from './use-today'

interface State<T> {
  data?: T
  /** The key that `data` answers. */
  answered?: string
  loading: boolean
  /** The key whose request failed. */
  failed?: string
}

/**
 * Loads data for `key` and loads again when the key changes. Only the newest request is heard: the answer of an older one is
 * dropped. A failed request keeps the last good data.
 */
export function useLoader<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ loading: true })
  const latest = useRef(0)
  const now = useRef({ key, load })
  useEffect(() => void (now.current = { key, load }))

  /** `quiet` keeps what is on screen usable meanwhile, for a refresh after a change. */
  const reload = useCallback(async (how: { quiet?: boolean } = {}) => {
    const request = ++latest.current
    const asked = now.current.key
    setState((last) => ({ ...last, loading: last.loading || !how.quiet, failed: undefined }))
    try {
      const data = await now.current.load()
      if (request === latest.current) setState({ data, answered: asked, loading: false })
    } catch {
      if (request === latest.current) setState((last) => ({ ...last, loading: false, failed: asked }))
    }
  }, [])

  useEffect(() => {
    void reload()
    return () => void latest.current++
  }, [key, reload])

  // What is late or due today changes with the day, and another tab can change everything.
  const day = useToday()
  const seen = useRef(day)
  useEffect(() => {
    if (seen.current === day) return
    seen.current = day
    void reload({ quiet: true })
  }, [day, reload])
  useEffect(() => {
    const changed = (event: StorageEvent) => event.key === STORAGE_KEY && void reload({ quiet: true })
    addEventListener('storage', changed)
    return () => removeEventListener('storage', changed)
  }, [reload])

  const failed = state.failed === key
  // In the first drawing after a new key the effect has not run yet: that is loading, too.
  return { data: state.data, loading: state.loading || (state.answered !== key && !failed), failed, reload }
}
