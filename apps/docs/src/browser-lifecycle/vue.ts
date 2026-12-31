import { IspaElement } from '@ispa-tech/element-vue'
import { createApp, createSSRApp } from 'vue'
import { fresh, ready, target } from './client.ts'
import Controls from './controls.vue'

;(fresh ? createApp : createSSRApp)(Controls, { drawn: fresh }).use(IspaElement).mount(target)
ready()
