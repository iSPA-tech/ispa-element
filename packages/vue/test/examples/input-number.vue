<script setup lang="ts">
import { IInputNumber } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const guests = ref(2)
</script>

<template>
  <IInputNumber v-model="guests" :min="0" :max="5" aria-label="Guests" />
</template>
