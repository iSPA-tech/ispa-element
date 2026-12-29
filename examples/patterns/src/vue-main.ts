import { createApp, h } from 'vue'
import { demo } from './demos'
import './setup'
import './vue.css'

const files = import.meta.glob('../../../agent-skills/shared/patterns/*/vue/*.vue', { eager: true, import: 'default' })
const { file, props } = demo('vue')

createApp({ render: () => h('div', { class: 'flex flex-col gap-4' }, props.map((each) => h(files[file] as any, each))) }).mount('#app')
