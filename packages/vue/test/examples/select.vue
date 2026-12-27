<script setup lang="ts">
import { ISelect } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const city = ref('hue')
const cities = [{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]
</script>

<template>
  <ISelect v-model="city" :options="cities" aria-label="City" />
</template>
