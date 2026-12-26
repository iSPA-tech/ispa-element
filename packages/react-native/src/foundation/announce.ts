import { useEffect } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

/** Says a text that also stands in a live region. iOS has no live regions; Android reads them itself and would say the text twice. */
export function announce(text: string) {
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text)
}

/** Says a text of a live region when it appears or changes. */
export function useAnnounce(text: string | undefined) {
  useEffect(() => {
    if (text) announce(text)
  }, [text])
}
