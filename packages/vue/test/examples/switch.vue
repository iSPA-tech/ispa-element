<script setup lang="ts">
import { ISwitch } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const on = ref(true)
</script>

<template>
  <ISwitch v-model="on" title="Two-step sign-in" desc="Ask for a code after the password." />
</template>
