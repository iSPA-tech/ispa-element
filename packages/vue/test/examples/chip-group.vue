<script setup lang="ts">
import { IChipGroup } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const kinds = ref(['cafe'])
const options = [{ value: 'cafe', label: 'Café', count: 12 }, { value: 'park', label: 'Park', count: 4 }]
</script>

<template>
  <IChipGroup v-model="kinds" :options="options" multiple label="Kind of place" />
</template>
