import { hydrate, mount } from 'svelte'
import { fresh, ready, target } from './client.ts'
import Controls from './controls.svelte'

;(fresh ? mount : hydrate)(Controls, { target })
ready()
