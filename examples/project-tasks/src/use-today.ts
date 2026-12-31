import { useSyncExternalStore } from 'react'
import { today } from './domain/dates'

/** Today as a value that screens follow: a page that is left open passes midnight. */
const subscribe = (changed: () => void) => {
  const timer = setInterval(changed, 60_000)
  document.addEventListener('visibilitychange', changed)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', changed)
  }
}
export const useToday = () => useSyncExternalStore(subscribe, today)
