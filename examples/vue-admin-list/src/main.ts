import { IspaElement } from '@ispa-tech/element-vue'
import { createApp } from 'vue'
import App from './App.vue'
import { createFakeApi } from './fake-api'
import { REGISTRY } from './icons'
import { en } from './locales/en'
import { vi } from './locales/vi'
import './style.css'

const messages = new URLSearchParams(location.search).get('lang') === 'vi' ? vi : en
document.documentElement.lang = messages === vi ? 'vi' : 'en'

createApp(App, { api: createFakeApi(), messages })
  .use(IspaElement, {
    locale: () => messages.locale,
    t: (key, fallback) => messages.library[key] ?? fallback,
    icons: REGISTRY,
  })
  .mount('#app')
