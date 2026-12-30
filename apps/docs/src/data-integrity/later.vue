<script setup lang="ts">
import { IChipGroup, ITree } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { KINDS, LOADED, NODES, SAVED } from './later.ts'
import { modelIs, send } from './record.ts'

const model = reactive({ rights: [...SAVED.rights], kinds: [...SAVED.kinds] })
modelIs(() => model)
const nodes = ref<Array<Record<string, unknown>>>(NODES)
const load = async () => void (nodes.value = LOADED)
</script>

<template>
  <form aria-label="Role" @submit.prevent="send(model)">
    <p><button type="submit">Save</button></p>
    <ITree v-model:checked-keys="model.rights" :tree-data="nodes" :load-data="load" checkable aria-label="Rights" />
    <IChipGroup v-model="model.kinds" :options="KINDS" multiple name="kinds" label="Kinds" />
  </form>
</template>
