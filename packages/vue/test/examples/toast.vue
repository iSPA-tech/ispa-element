<script setup lang="ts">
import { IButton, IToast, message } from '@ispa-tech/element-vue'
</script>

<template>
  <!-- Once, near the root of the application. -->
  <IToast />
  <IButton @click="message.success('Saved')">Save</IButton>
</template>
