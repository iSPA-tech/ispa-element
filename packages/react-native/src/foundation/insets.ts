import { useContext } from 'react'
import { initialWindowMetrics, SafeAreaInsetsContext, type EdgeInsets } from 'react-native-safe-area-context'

const NONE: EdgeInsets = { top: 0, bottom: 0, left: 0, right: 0 }

/** The space of the notch and of the home bar, also in an app without a `SafeAreaProvider`. */
export const useInsets = (): EdgeInsets => useContext(SafeAreaInsetsContext) ?? initialWindowMetrics?.insets ?? NONE
