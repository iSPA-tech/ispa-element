import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { AccessibilityInfo, useColorScheme } from 'react-native'
import { textsVi } from './theme/texts-vi.g'
import { createTheme, type IspaTheme, type IspaThemeOptions } from './theme/theme'

/** Gives the text for a key of the contracts (`ispa.input.clear`). `fallback` is the text of the component. */
export type IspaTranslate = (key: string, fallback: string, params?: Record<string, unknown>) => string

export interface IspaConfig {
  theme: IspaTheme
  /** The text for a key, with its `{name}` places filled in. */
  t: IspaTranslate
  /** For numbers, dates and the first day of the week. */
  locale: string
  /** The system asks for less movement. */
  reducedMotion: boolean
}

export interface IspaProviderProps {
  /** Left out, the theme follows the system. */
  colorScheme?: 'light' | 'dark'
  /** Keep the object outside the component, or in a `useMemo`. */
  theme?: IspaThemeOptions
  t?: IspaTranslate
  /** Such as `vi-VN`, with which the components have Vietnamese texts of their own. Left out, it is the one of the device, for numbers and dates only. */
  locale?: string
  children?: ReactNode
}

const Given = createContext<Omit<IspaProviderProps, 'children'>>({})
const Theme = createContext<IspaTheme | null>(null)
const defaultLight = createTheme(false)
const defaultDark = createTheme(true)
const deviceLocale = Intl.DateTimeFormat().resolvedOptions().locale

/**
 * Gives the components below it their theme and their texts. It is optional: without one they follow the light or dark setting of the system
 * and use the English texts. A provider inside another one changes only what it is given.
 */
export function IspaProvider({ children, colorScheme, theme, t, locale }: IspaProviderProps) {
  const outer = useContext(Given)
  const system = useColorScheme()
  const given = useMemo(
    () => ({ colorScheme: colorScheme ?? outer.colorScheme, theme: theme ?? outer.theme, t: t ?? outer.t, locale: locale ?? outer.locale }),
    [outer, colorScheme, theme, t, locale],
  )
  const dark = (given.colorScheme ?? system) === 'dark'
  const look = useMemo(() => createTheme(dark, given.theme), [dark, given.theme])
  return (
    <Given.Provider value={given}>
      <Theme.Provider value={look}>{children}</Theme.Provider>
    </Given.Provider>
  )
}

let reduced = false
let watching = false
const listeners = new Set<() => void>()
function watch(listener: () => void) {
  listeners.add(listener)
  if (!watching) {
    watching = true
    const set = (on: boolean) => {
      reduced = on
      listeners.forEach((l) => l())
    }
    AccessibilityInfo.isReduceMotionEnabled()?.then(set)
    AccessibilityInfo.addEventListener('reduceMotionChanged', set)
  }
  return () => void listeners.delete(listener)
}
const isReduced = () => reduced

export function useIspaConfig(): IspaConfig {
  const system = useColorScheme()
  const theme = useContext(Theme) ?? (system === 'dark' ? defaultDark : defaultLight)
  const { t: translate, locale } = useContext(Given)
  const reducedMotion = useSyncExternalStore(watch, isReduced, isReduced)
  return useMemo(
    () => ({
      theme,
      locale: locale ?? deviceLocale,
      reducedMotion,
      t: (key, english, params) => {
        // The language of the device says nothing about the texts of the app, so only a given locale counts.
        const own = (/^vi\b/i.test(locale ?? '') && textsVi[key]) || english
        return (translate?.(key, own, params) ?? own).replace(/\{(\w+)\}/g, (place, name: string) => (params && name in params ? String(params[name]) : place))
      },
    }),
    [theme, translate, locale, reducedMotion],
  )
}
