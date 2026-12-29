<script setup lang="ts">
import { IDatePicker, IDropdown, IMenu, IMenuItem, IModal, IPopover, ITimePicker, ITooltip } from '@ispa-tech/element-vue'
import { ref } from 'vue'
import { expose } from './escape-order.ts'

const dialog = ref(false)
expose({ show: (open) => (dialog.value = open) })
</script>

<template>
  <IPopover trigger="click">
    <button type="button">Panel</button>
    <template #content><button type="button" @click="dialog = true">Open over it</button></template>
  </IPopover>
  <IDropdown :trigger="['click']">
    <button type="button">Menu</button>
    <template #overlay>
      <IMenu><IMenuItem key="one">Entry</IMenuItem></IMenu>
    </template>
  </IDropdown>
  <IDatePicker aria-label="Day" />
  <ITimePicker aria-label="Hour" />
  <p><ITooltip title="A hint"><button type="button">Hint</button></ITooltip></p>
  <IModal v-model="dialog" title="Dialog" @ok="dialog = false">
    <input aria-label="Name" />
    <IPopover trigger="click">
      <button type="button">Inner</button>
      <template #content><button type="button">Inside the dialog</button></template>
    </IPopover>
  </IModal>
</template>
