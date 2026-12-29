<script setup lang="ts">
import { IButton, IResult } from '@ispa-tech/element-vue'
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <h1 class="sr-only">Page not found</h1>
  <i-result status="404" title="Page not found" sub-title="There is nothing at this address.">
    <template #extra>
      <i-button variant="primary" @click="router.push('/')">Back to the dashboard</i-button>
    </template>
  </i-result>
</template>
