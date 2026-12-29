<script setup lang="ts">
import { IInput } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const name = ref('Ada')
</script>

<template>
  <label for="name">Name</label>
  <IInput id="name" v-model="name" />
</template>
