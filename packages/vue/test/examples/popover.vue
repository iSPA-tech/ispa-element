<script setup lang="ts">
import { IButton, IPopover } from '@ispa-tech/element-vue'
</script>

<template>
  <IPopover title="Filters">
    <IButton>Filters</IButton>
    <template #content>Only posts that are published.</template>
  </IPopover>
</template>
