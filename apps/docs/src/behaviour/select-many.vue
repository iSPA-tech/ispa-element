<script setup lang="ts">
// A page for packages/gate/src/select-many.spec.ts, not an example: a select with several values in every size.
import { ISelect } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const sizes = ['xs', 'sm', 'base', 'md', 'lg']
const options = ['Hue', 'Hanoi', 'Da Lat'].map((label) => ({ label, value: label }))
const one = ref(['Hue'])
const all = ref(['Hue', 'Hanoi', 'Da Lat'])
</script>

<template>
  <div v-for="size in sizes" :key="size">
    <div :data-testid="`one-${size}`"><ISelect v-model="one" mode="multiple" :size="size" :options="options" aria-label="One" class="w-full" /></div>
    <div :data-testid="`all-${size}`"><ISelect v-model="all" mode="multiple" :size="size" :options="options" aria-label="All" class="w-full" /></div>
  </div>
</template>
