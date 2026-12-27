import { inject, type InjectionKey } from 'vue'
import type { FormFieldContext } from './form-field'

export type IspaElementOptions = {
  /** BCP 47 locale used for number and date formatting. */
  locale?: () => string
  /** Translate a key; `fallback` is the English default string from the component. */
  t?: (key: string, fallback: string) => string
  /** Icon name to SVG path map. */
  icons?: Record<string, string>
  /** Render links through vue-router when true. */
  router?: boolean
  /**
   * The form item around a control, called in the `setup` of every input. When the page uses its own form items, pass
   * `Form.useInjectFormItemContext`: the form item's rules then validate element inputs on change and on blur.
   */
  formField?: () => FormFieldContext | undefined
}

export const defaultConfig: Required<IspaElementOptions> = {
  locale: () => 'en-US',
  t: (_key, fallback) => fallback,
  icons: {},
  router: false,
  formField: () => undefined,
}

/**
 * The key the plugin provides its options under. An application that imports components one by one, without the plugin, provides
 * its options under this key itself; the options it leaves out keep their defaults.
 */
export const ISPA_ELEMENT_CONFIG: InjectionKey<IspaElementOptions> = Symbol('ISPA_ELEMENT_CONFIG')

/**
 * The `t` option for a text pack (`@ispa-tech/element-vue/locale/vi`): the pack's text, or the component's English one for a key
 * the pack does not have.
 */
export function textsOf(pack: Record<string, string>): NonNullable<IspaElementOptions['t']> {
  return (key, fallback) => (Object.hasOwn(pack, key) ? pack[key]! : fallback)
}

export function useIspaConfig(): Required<IspaElementOptions> {
  const given = inject(ISPA_ELEMENT_CONFIG, defaultConfig)
  return given === defaultConfig ? defaultConfig : { ...defaultConfig, ...given }
}
