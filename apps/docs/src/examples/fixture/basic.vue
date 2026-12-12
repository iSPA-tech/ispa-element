<script setup lang="ts">
import { ref } from 'vue'

const open = ref(true)
</script>

<template>
  <div class="p-6">
    <button
      type="button"
      class="h-(--button-h-md) rounded-(--button-radius) bg-primary px-4 text-on-primary"
      :aria-pressed="open"
      @click="open = !open"
    >
      Toggle box
    </button>
    <div
      aria-hidden="true"
      class="mt-4 size-24 rounded-(--card-radius) bg-primary-soft transition-opacity duration-base ease-standard"
      :class="open ? 'opacity-100' : 'opacity-0'"
    />
  </div>
</template>
