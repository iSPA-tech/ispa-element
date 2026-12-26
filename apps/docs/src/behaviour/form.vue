<script setup lang="ts">
import { IButton } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const loading = ref(false)
</script>

<template>
  <form action="/behaviour-sent" target="sink">
    <input name="title" aria-label="Title" />
    <IButton native-type="submit">Draft</IButton>
    <IButton native-type="submit" :loading="loading" @click="loading = true">Publish</IButton>
  </form>
  <button type="button" @click="loading = true">Start loading</button>
  <button type="button" @click="loading = false">Stop loading</button>
</template>
