import type { App, Plugin } from 'vue'
import * as components from './components/index'
import { defaultConfig, ISPA_ELEMENT_CONFIG, type IspaElementOptions } from './config'

export const IspaElement: Plugin<[IspaElementOptions?]> = {
  install(app: App, options: IspaElementOptions = {}) {
    app.provide(ISPA_ELEMENT_CONFIG, { ...defaultConfig, ...options })
    for (const [name, component] of Object.entries(components)) app.component(name, component as never)
  },
}
