export type Platform = 'ios' | 'android' | 'other'

type NavigatorWithHint = Navigator & { userAgentData?: { platform?: string } }

/**
 * The mobile platform of the visitor, to pick which store link leads. It reads the browser's platform hint
 * (`userAgentData.platform`) first and falls back to the user agent. An iPad that presents a desktop ("Macintosh")
 * user agent has more than one touch point, which a Mac does not. Anything else is `other`.
 */
export function detectPlatform(nav: Navigator | undefined = typeof navigator === 'undefined' ? undefined : navigator): Platform {
  if (!nav) return 'other'
  const hint = (nav as NavigatorWithHint).userAgentData?.platform?.toLowerCase()
  if (hint === 'android') return 'android'
  if (hint === 'ios') return 'ios'
  const ua = nav.userAgent ?? ''
  if (/android/i.test(ua)) return 'android'
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios'
  if (/macintosh/i.test(ua) && (nav.maxTouchPoints ?? 0) > 1) return 'ios'
  return 'other'
}
