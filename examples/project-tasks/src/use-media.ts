import { useCallback, useSyncExternalStore } from 'react'

export function useMedia(query: string) {
  const subscribe = useCallback(
    (changed: () => void) => {
      const media = matchMedia(query)
      media.addEventListener('change', changed)
      return () => media.removeEventListener('change', changed)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches)
}
/** The widths where the layout changes: a table instead of stacked records, and every column of a table. */
export const useTableWidth = () => useMedia('(min-width: 48rem)')
export const useFullWidth = () => useMedia('(min-width: 80rem)')
