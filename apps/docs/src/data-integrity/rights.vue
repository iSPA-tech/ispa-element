<script setup lang="ts">
import { ITree } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { modelIs, send } from './record.ts'
import { nodes, PARENTS, SAVED } from './rights.ts'

const model = reactive({ rights: [...SAVED], unknown: [...SAVED] })
const told = ref<unknown[]>([])
modelIs(() => ({ ...model, told: told.value }))
const [first, second] = [ref(nodes(false)), ref(nodes(false))]
</script>

<template>
  <form aria-label="Role" @submit.prevent="send(model)">
    <p><button type="submit">Save</button></p>
    <ITree v-model:checked-keys="model.rights" :tree-data="first" :load-data="async () => void (first = nodes(true))" :parent-keys="PARENTS" checkable aria-label="Rights" />
    <ITree v-model:checked-keys="model.unknown" :tree-data="second" :load-data="async () => void (second = nodes(true))" checkable aria-label="Unknown" @check="(_keys: unknown, info: any) => (told = info.unplacedKeys)" />
  </form>
</template>
