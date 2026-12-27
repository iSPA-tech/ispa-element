<script setup lang="ts">
import { IActionBar, IModal } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { expose } from './dialog-stack.ts'

const open = reactive({ a: false, b: false, c: false })
const bar = ref(false)
expose({
  show: (...names) => names.forEach((name) => (open[name] = true)),
  shut: (...names) => names.forEach((name) => (open[name] = false)),
  bar: (on) => (bar.value = on),
})
</script>

<template>
  <section aria-label="Area"><button type="button" @click="open.a = true">Open A</button></section>
  <IModal v-model="open.a" title="Dialog A"><input aria-label="Name" /> <button type="button" @click="open.b = true">Open B</button></IModal>
  <IModal v-model="open.b" title="Dialog B"><input aria-label="Name" /> <button type="button" @click="open.c = true">Open C</button></IModal>
  <IModal v-model="open.c" title="Dialog C"><input aria-label="Name" /></IModal>
  <IActionBar v-model="bar">
    <template #actions><button type="button" @click="bar = false">Discard</button></template>
  </IActionBar>
</template>
