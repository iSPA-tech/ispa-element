import { ISPA_ELEMENT_CONFIG, textsOf } from '@ispa-tech/element-vue'
import enTexts from '@ispa-tech/element-vue/locale/en'
import viTexts from '@ispa-tech/element-vue/locale/vi'
import { createApp } from 'vue'
import App from './App.vue'
import { createFakeApi } from './fake-api'
import { REGISTRY } from './icons'
import { en } from './locales/en'
import { vi } from './locales/vi'
import './style.css'

const messages = new URLSearchParams(location.search).get('lang') === 'vi' ? vi : en
document.documentElement.lang = messages === vi ? 'vi' : 'en'

const api = createFakeApi()
// For the browser tests, which count the list requests.
Object.assign(window, { fakeApi: api })

// Each file imports the components it uses by name, so the plugin is left out and its options are given here.
createApp(App, { api, messages })
  .provide(ISPA_ELEMENT_CONFIG, {
    locale: () => messages.locale,
    // The library ships its own texts. To change one, spread the pack: textsOf({ ...viTexts, 'ispa.modal.ok': '...' }).
    t: textsOf(messages === vi ? viTexts : enTexts),
    icons: REGISTRY,
  })
  .mount('#app')
