<!-- The shape of the page of one record while it loads, so that little moves when it arrives. -->
<script setup lang="ts">
import { ICard, ISkeleton } from '@ispa-tech/element-vue'
</script>

<template>
  <div class="mt-2 space-y-6">
    <i-skeleton class="h-8 max-w-64 pt-2" :rows="1" />
    <i-card><i-skeleton :rows="2" silent /></i-card>
    <i-card><i-skeleton :rows="6" silent /></i-card>
  </div>
</template>
