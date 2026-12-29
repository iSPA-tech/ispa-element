<script setup lang="ts">
import { IBreadcrumb } from '@ispa-tech/element-vue'

const items = [{ label: 'Home', href: '/' }, { label: 'Products', href: '/products' }, { label: 'Desk lamp' }]
</script>

<template>
  <IBreadcrumb :items="items" />
</template>
