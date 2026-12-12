import { inject, type InjectionKey } from 'vue'

export type IspaElementOptions = {
  /** BCP 47 locale used for number and date formatting. */
  locale?: () => string
  /** Translate a key; `fallback` is the English default string from the component. */
  t?: (key: string, fallback: string) => string
  /** Icon name to SVG path map. */
  icons?: Record<string, string>
  /** Render links through vue-router when true. */
  router?: boolean
}

export const defaultConfig: Required<IspaElementOptions> = {
  locale: () => 'en-US',
  t: (_key, fallback) => fallback,
  icons: {},
  router: false,
}

export const ISPA_ELEMENT_CONFIG: InjectionKey<Required<IspaElementOptions>> = Symbol('ISPA_ELEMENT_CONFIG')

export function useIspaConfig(): Required<IspaElementOptions> {
  return inject(ISPA_ELEMENT_CONFIG, defaultConfig)
}
