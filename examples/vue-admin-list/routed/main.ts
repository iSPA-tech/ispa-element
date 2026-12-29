import { ISPA_ELEMENT_CONFIG, textsOf } from '@ispa-tech/element-vue'
import enTexts from '@ispa-tech/element-vue/locale/en'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { REGISTRY } from '../src/icons'
import { en } from '../src/locales/en'
import About from './About.vue'
import People from './People.vue'
import Shell from './Shell.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/people' },
    { path: '/people', component: People },
    { path: '/about', component: About },
  ],
})

createApp(Shell)
  .use(router)
  .provide(ISPA_ELEMENT_CONFIG, { locale: () => en.locale, t: textsOf(enTexts), icons: REGISTRY })
  .mount('#app')
