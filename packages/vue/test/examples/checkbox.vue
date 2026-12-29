<script setup lang="ts">
import { ICheckbox } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const agreed = ref(true)
</script>

<template>
  <ICheckbox v-model="agreed">I agree to the terms</ICheckbox>
</template>
