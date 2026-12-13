<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(true)
</script>

<template>
  <div class="grid gap-6 p-6 sm:grid-cols-2">
    <i-card title="Delivery">
      <template #extra><a class="text-primary-ink underline" href="#delivery">Edit</a></template>
      <p class="text-sm">Ships in two days.</p>
    </i-card>
    <i-card size="small" title="Small card" extra="Plain extra">
      <p class="text-sm">Tighter bar and body.</p>
    </i-card>
    <i-card :bordered="false" class="shadow-sm">
      <p class="text-sm">No title bar and no outline.</p>
    </i-card>
    <i-card title="Loading" :loading="loading">
      <p class="text-sm">Loaded content.</p>
      <button class="mt-2 text-sm underline" type="button" @click="loading = !loading">Toggle loading</button>
    </i-card>
  </div>
</template>
