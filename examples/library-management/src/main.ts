import { applyTheme, readTheme } from '@ispa-tech/element-core'
import { ISPA_ELEMENT_CONFIG, textsOf } from '@ispa-tech/element-vue'
import { createApp } from 'vue'
import App from './App.vue'
import { REGISTRY } from './icons'
import { router } from './router'
import './style.css'

/** Two texts of the date field in the words of the desk. The limits stand under each field. */
const TEXTS = {
  'ispa.datepicker.invalid': 'This is not a date. Write it like {format}',
  'ispa.datepicker.blocked': 'This date is outside the limits',
}

// The stored theme before the first paint.
applyTheme(readTheme())

createApp(App)
  .use(router)
  // The components are imported by name where they are used, so only their options are given here.
  .provide(ISPA_ELEMENT_CONFIG, { locale: () => 'en-GB', icons: REGISTRY, router: true, t: textsOf(TEXTS) })
  .mount('#app')
