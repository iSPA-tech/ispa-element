<script lang="ts">
const api = createFakeApi()
// For the browser tests, which count the list requests.
Object.assign(window, { fakeApi: api })
</script>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import App from '../src/App.vue'
import { createFakeApi } from '../src/fake-api'
import { en } from '../src/locales/en'
import { vueRouterSource } from './vue-router-source'

const source = vueRouterSource(useRouter())
</script>

<template>
  <App :api="api" :messages="en" :source="source" />
</template>
