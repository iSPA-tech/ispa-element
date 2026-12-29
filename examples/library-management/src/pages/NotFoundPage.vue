<script setup lang="ts">
import { IButton, IResult } from '@ispa-tech/element-vue'
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <!-- The title of `i-result` is a level 2 heading, so the page's level 1 heading stands beside it. -->
  <h1 class="sr-only">Page not found</h1>
  <i-result status="404" title="There is nothing at this address">
    <template #extra><i-button variant="primary" @click="router.push('/')">Go to Today</i-button></template>
  </i-result>
</template>
