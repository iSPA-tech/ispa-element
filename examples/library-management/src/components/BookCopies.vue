<!-- How many copies are on the shelf, and the way to the loans of the others: who has them, and until when. -->
<script setup lang="ts">
import { ITag } from '@ispa-tech/element-vue'
import { RouterLink } from 'vue-router'
import type { BookRow } from '../data/api'

defineProps<{ book: BookRow; labelled?: boolean }>()
</script>

<template>
  <span class="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
    <span v-if="book.available" class="whitespace-nowrap tabular-nums">{{ book.available }} of {{ book.copies }}{{ labelled ? ' on the shelf' : '' }}</span>
    <i-tag v-else color="warning">{{ book.copies ? 'All copies out' : 'No copies' }}</i-tag>
    <RouterLink v-if="book.onLoan" :to="{ path: '/loans', query: { q: book.isbn } }" :aria-label="`${book.onLoan} on loan: ${book.title}`" class="whitespace-nowrap text-primary-ink hover:underline">{{ book.onLoan }} on loan</RouterLink>
  </span>
</template>
