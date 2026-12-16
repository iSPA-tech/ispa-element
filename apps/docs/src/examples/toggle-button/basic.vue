<script setup lang="ts">
import { ref } from 'vue'

const liked = ref(false)
const likes = ref(128)
const starred = ref(true)
const onLike = (value: boolean) => (likes.value += value ? 1 : -1)
</script>

<template>
  <div class="flex max-w-xl flex-wrap items-center gap-3 p-6">
    <i-toggle-button v-model:pressed="liked" label="Like" :count="likes" @change="onLike" />
    <i-toggle-button v-model:pressed="starred" label="Favourite" icon="star" size="md" />
  </div>
</template>
