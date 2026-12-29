<script setup lang="ts">
import { IActionBar, IDatePicker, IModal, IPopover, ISelect, ITimePicker } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { expose } from './dialog-stack.ts'

const open = reactive({ a: false, b: false, c: false })
const gone = reactive({ a: false, b: false, c: false })
const chosen = reactive({ colour: undefined, day: undefined, hour: undefined })
const bar = ref(false)
expose({
  show: (...names) => names.forEach((name) => (open[name] = true)),
  shut: (...names) => names.forEach((name) => (open[name] = false)),
  drop: (name) => (gone[name] = true),
  bar: (on) => (bar.value = on),
})
</script>

<template>
  <section aria-label="Area"><button type="button" @click="open.a = true">Open A</button></section>
  <IModal v-if="!gone.a" v-model="open.a" title="Dialog A"><input aria-label="Name" /> <button type="button" @click="open.b = true">Open B</button></IModal>
  <IModal v-if="!gone.b" v-model="open.b" title="Dialog B">
    <input aria-label="Name" /> <button type="button" @click="open.c = true">Open C</button>
    <IPopover trigger="click"><button type="button">Panel</button><template #content><button type="button">In the panel</button></template></IPopover>
    <ISelect v-model="chosen.colour" aria-label="Colour" :options="[{ value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }]" />
    <IDatePicker v-model="chosen.day" aria-label="Day" />
    <ITimePicker v-model="chosen.hour" aria-label="Hour" />
  </IModal>
  <IModal v-if="!gone.c" v-model="open.c" title="Dialog C"><input aria-label="Name" /></IModal>
  <IActionBar v-model="bar">
    <template #actions><button type="button" @click="bar = false">Discard</button></template>
  </IActionBar>
</template>
