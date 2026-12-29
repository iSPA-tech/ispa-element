import { useCallback, useLayoutEffect, useRef, useState } from 'react'

/**
 * Loads data for `key` and loads again when the key changes. Only the newest request is heard: the answer of an
 * older one is dropped. A failed request keeps the last good data.
 */
export function useLoader<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; loading: boolean; failed: boolean }>({ loading: true, failed: false })
  const latest = useRef(0)
  const loader = useRef(load)
  useLayoutEffect(() => {
    loader.current = load
  })

  /** `quiet` keeps what is on screen usable meanwhile, for a refresh after a change. */
  const reload = useCallback(async (quiet = false) => {
    const request = ++latest.current
    setState((last) => ({ ...last, loading: quiet ? last.loading : true, failed: false }))
    try {
      const data = await loader.current()
      if (request === latest.current) setState({ data, loading: false, failed: false })
    } catch {
      if (request === latest.current) setState((last) => ({ ...last, loading: false, failed: true }))
    }
  }, [])

  // A layout effect, so the screen is never painted with a new query and without the loading state.
  useLayoutEffect(() => {
    void reload()
    return () => void latest.current++
  }, [key, reload])

  return { ...state, reload }
}
