import { ICheckbox, IRadio, IRadioGroup } from '@ispa-tech/element-vue'
import { createApp, h, ref } from 'vue'
import { ready, target } from './client.ts'

// A choice that has fields of its own beside it. `again` draws it once more on a page that is loaded, as a dialog does.
const drawn = ref(0)
Object.assign(window, { again: () => drawn.value++ })
const render = () =>
  h('form', { key: drawn.value }, [
    h(IRadioGroup, { name: 'delivery', modelValue: 'courier' }, () => [
      h(IRadio, { value: 'courier' }, () => 'Courier'), h(IRadio, { value: 'shop' }, () => 'Shop'),
      h(ICheckbox, { name: 'gift', modelValue: true }, () => 'Gift'), h('input', { type: 'checkbox', name: 'own', checked: true, 'aria-label': 'Own' }),
      h(IRadioGroup, { name: 'speed', modelValue: 'fast', options: ['fast', 'slow'] }),
    ]),
  ])
createApp({ render }).mount(target)
ready()
