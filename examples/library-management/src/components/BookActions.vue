<!-- The actions of one book: in their own column on a wide screen, under the title on a phone, where Delete is left to the page of the book. -->
<script setup lang="ts">
import { IButton } from '@ispa-tech/element-vue'
import { useRouter } from 'vue-router'
import type { BookRow } from '../data/api'

defineProps<{ book: BookRow }>()
defineEmits<{ edit: []; remove: [] }>()
const router = useRouter()
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <i-button size="sm" class="max-md:min-h-9" :disabled="!book.available" :aria-label="`Lend ${book.title}`" @click="router.push({ path: '/lend', query: { book: book.id } })">Lend</i-button>
    <i-button size="sm" class="max-md:min-h-9" :aria-label="`Edit ${book.title}`" @click="$emit('edit')">Edit</i-button>
    <i-button size="sm" class="max-md:hidden" :aria-label="`Delete ${book.title}`" @click="$emit('remove')">Delete</i-button>
  </div>
</template>
