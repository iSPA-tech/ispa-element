<script setup lang="ts">
import { IAlert, IButton } from '@ispa-tech/element-vue'

defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <i-alert variant="danger" :message="message">
    <template #action>
      <i-button @click="$emit('retry')">Retry</i-button>
    </template>
  </i-alert>
</template>
