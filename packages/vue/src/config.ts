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
   * The form item around a control, called in the `setup` of every input. With ant-design-vue forms, pass
   * `Form.useInjectFormItemContext`: the form item's rules then validate element inputs on change and on blur.
   */
  formField?: () => FormFieldContext | undefined
  /**
   * Called in the `setup` of every `i-form-item` with the item, so controls of another library inside it can report
   * changes (with ant-design-vue: hand it to that library's form item context). Until the admin has no antd control
   * left inside a form.
   */
  provideFormItem?: (item: FormFieldContext & { clearValidate(): void }) => void
}

export const defaultConfig: Required<IspaElementOptions> = {
  locale: () => 'en-US',
  t: (_key, fallback) => fallback,
  icons: {},
  router: false,
  formField: () => undefined,
  provideFormItem: () => {},
}

export const ISPA_ELEMENT_CONFIG: InjectionKey<Required<IspaElementOptions>> = Symbol('ISPA_ELEMENT_CONFIG')

export function useIspaConfig(): Required<IspaElementOptions> {
  return inject(ISPA_ELEMENT_CONFIG, defaultConfig)
}
