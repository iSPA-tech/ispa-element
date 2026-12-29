import { applyTheme, readTheme } from '@ispa-tech/element-core'
import { ISPA_ELEMENT_CONFIG } from '@ispa-tech/element-vue'
import { createApp } from 'vue'
import App from './App.vue'
import { REGISTRY } from './icons'
import { router } from './router'
import './style.css'

// The stored theme before the first paint.
applyTheme(readTheme())

createApp(App)
  .use(router)
  // The components are imported by name where they are used, so only their options are given here.
  .provide(ISPA_ELEMENT_CONFIG, { locale: () => 'en-US', icons: REGISTRY, router: true })
  .mount('#app')
