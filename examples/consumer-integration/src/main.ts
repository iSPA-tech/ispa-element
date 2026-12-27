import { ISPA_ELEMENT_CONFIG, textsOf } from '@ispa-tech/element-vue'
import texts from '@ispa-tech/element-vue/locale/en'
import { createApp, type Component } from 'vue'
import './style.css'

// One page per case: ?case=coupon opens src/cases/coupon.vue.
const cases = import.meta.glob<Component>('./cases/*.vue', { eager: true, import: 'default' })
const name = new URLSearchParams(location.search).get('case') ?? 'coupon'

createApp(cases[`./cases/${name}.vue`]!)
  .provide(ISPA_ELEMENT_CONFIG, { locale: () => 'en-US', t: textsOf(texts) })
  .mount('#app')
