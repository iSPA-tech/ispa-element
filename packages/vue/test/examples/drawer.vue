<script setup lang="ts">
import { IDrawer } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const open = ref(true)
</script>

<template>
  <IDrawer v-model="open" title="Edit post" :width="480">
    <p>The page behind waits.</p>
  </IDrawer>
</template>
