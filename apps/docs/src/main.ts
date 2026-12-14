import { mdiAccountGroup, mdiArrowDown, mdiArrowUp, mdiCheck, mdiCog, mdiHome, mdiInboxOutline, mdiMagnify, mdiReloadAlert } from '@mdi/js'
import { createApp } from 'vue'
import { IspaElement } from '@ispa-tech/element-vue'
import App from './App.vue'
import './style.css'

// The package ships no icon map: an application registers the icons it uses. `reload-alert` is the fallback
// for unknown names.
const icons = {
  'account-group': mdiAccountGroup,
  'arrow-down': mdiArrowDown,
  'arrow-up': mdiArrowUp,
  check: mdiCheck,
  cog: mdiCog,
  home: mdiHome,
  'inbox-outline': mdiInboxOutline,
  magnify: mdiMagnify,
  'reload-alert': mdiReloadAlert,
}

createApp(App).use(IspaElement, { icons }).mount('#app')
