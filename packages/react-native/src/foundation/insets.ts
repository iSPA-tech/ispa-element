import { useContext, useSyncExternalStore } from 'react'
import { Keyboard, Platform, type EmitterSubscription } from 'react-native'
import { initialWindowMetrics, SafeAreaInsetsContext, type EdgeInsets } from 'react-native-safe-area-context'

const NONE: EdgeInsets = { top: 0, bottom: 0, left: 0, right: 0 }

let typing = false
let heard: EmitterSubscription[] = []
const listeners = new Set<() => void>()
function hear(shown: boolean) {
  typing = shown
  listeners.forEach((listener) => listener())
}
/** Listens once for all, and before the keyboard moves where the system says so, to move along with it. */
function listen(listener: () => void) {
  if (!listeners.size) {
    const [show, hide] = Platform.OS === 'ios' ? (['keyboardWillShow', 'keyboardWillHide'] as const) : (['keyboardDidShow', 'keyboardDidHide'] as const)
    typing = Keyboard.isVisible()
    heard = [Keyboard.addListener(show, () => hear(true)), Keyboard.addListener(hide, () => hear(false))]
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) heard.forEach((subscription) => subscription.remove())
  }
}
const read = () => typing

/** The space of the notch and of the home bar, also in an app without a `SafeAreaProvider`. An open keyboard covers the home bar. */
export function useInsets(): EdgeInsets {
  const insets = useContext(SafeAreaInsetsContext) ?? initialWindowMetrics?.insets ?? NONE
  return useSyncExternalStore(listen, read, read) ? { ...insets, bottom: 0 } : insets
}
