<script setup lang="ts">
import { ITabPanel, ITabs } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const view = ref('details')
</script>

<template>
  <ITabs v-model="view" aria-label="Report">
    <ITabPanel key="overview" tab="Overview">Overview body.</ITabPanel>
    <ITabPanel key="details" tab="Details">Details body.</ITabPanel>
  </ITabs>
</template>
