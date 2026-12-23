import { createContext, useContext, useMemo, type ReactNode } from 'react'

export interface IspaConfig {
  /** Translate a key; `fallback` is the English default string from the component. */
  t: (key: string, fallback: string, params?: Record<string, unknown>) => string
}

const defaults: IspaConfig = { t: (_key, fallback) => fallback }
const ConfigContext = createContext(defaults)

export interface IspaProviderProps extends Partial<IspaConfig> {
  children?: ReactNode
}

/** Gives the components below it their texts. Without a provider they use the English defaults. */
export function IspaProvider({ t = defaults.t, children }: IspaProviderProps) {
  const config = useMemo(() => ({ t }), [t])
  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>
}

export const useIspaConfig = (): IspaConfig => useContext(ConfigContext)

/** Class names joined, the empty ones left out. */
export const cx = (...names: Array<string | false | null | undefined>): string | undefined => names.filter(Boolean).join(' ') || undefined
