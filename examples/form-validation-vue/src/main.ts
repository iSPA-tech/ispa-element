import { ISPA_ELEMENT_CONFIG } from '@ispa-tech/element-vue'
import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

createApp(App).provide(ISPA_ELEMENT_CONFIG, { locale: () => 'en-US' }).mount('#app')
