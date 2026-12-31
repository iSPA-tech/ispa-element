import { mount } from 'svelte'
import { ready, target } from './client.ts'
import Late from './late.svelte'

mount(Late, { target })
ready()
