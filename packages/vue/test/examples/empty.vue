<script setup lang="ts">
import { IButton, IEmpty } from '@ispa-tech/element-vue'
</script>

<template>
  <IEmpty title="No orders yet" description="New orders show up here.">
    <template #action><IButton variant="primary">Create an order</IButton></template>
  </IEmpty>
</template>
