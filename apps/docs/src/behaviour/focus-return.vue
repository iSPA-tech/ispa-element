<script setup lang="ts">
import { confirm, IConfirm, IDropdown, IMenu, IMenuItem, IModal, IPopconfirm, IPopover, ISpin, ISwitch } from '@ispa-tech/element-vue'
import { ref } from 'vue'
import { expose, how } from './focus-return.ts'

const kind = how()
const dialog = ref(false)
const save = ref(false)
const loading = ref(false)
const panel = ref(false)
const on = ref(false)
const saving = ref(false)
const ask = () => confirm({ title: 'Sure?' })
function done() {
  save.value = false
  loading.value = true
}
expose({ load: (on) => (loading.value = on), busy: (on) => (saving.value = on) })
</script>

<template>
  <IConfirm />
  <button type="button">Elsewhere</button>
  <IDropdown :trigger="['click']">
    <button type="button">Menu</button>
    <template #overlay>
      <IMenu>
        <IMenuItem key="open" @click="dialog = true">Open dialog</IMenuItem>
        <IMenuItem key="ask" @click="ask">Ask</IMenuItem>
      </IMenu>
    </template>
  </IDropdown>
  <IDropdown :trigger="['contextmenu']">
    <button type="button">Context</button>
    <template #overlay>
      <IMenu><IMenuItem key="open" @click="dialog = true">Open dialog</IMenuItem></IMenu>
    </template>
  </IDropdown>
  <IPopover v-model="panel" trigger="click">
    <button type="button">Panel</button>
    <template #content>
      <button type="button" @click="((panel = false), (dialog = true))">Close and open</button>
      <button type="button" @click="dialog = true">Open over it</button>
    </template>
  </IPopover>
  <IPopconfirm title="Really?" @confirm="dialog = true"><button type="button">Question</button></IPopconfirm>
  <section aria-label="Area">
    <ISpin :spinning="kind === 'spin' && loading">
      <button v-if="!(kind === 'removed' && loading)" type="button" :disabled="kind === 'disabled' && loading" @click="save = true">Inside</button>
      <IDropdown :trigger="['click']">
        <button type="button">Row menu</button>
        <template #overlay>
          <IMenu><IMenuItem key="save" @click="save = true">Save row</IMenuItem></IMenu>
        </template>
      </IDropdown>
    </ISpin>
  </section>
  <form><ISwitch v-model="on" title="Notify" text-on="Text on" text-off="Text off" :loading="saving" @toggle="saving = true" /></form>
  <IModal v-model="dialog" title="Dialog" @ok="dialog = false"><input aria-label="Name" /></IModal>
  <IModal v-model="save" title="Save" @ok="done"><input aria-label="Reason" /></IModal>
</template>
