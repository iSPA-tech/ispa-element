<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { confirm } from '@ispa-tech/element-vue'

const books = ref(['Dune', 'Emma', 'Ulysses'])
const heading = useTemplateRef<HTMLElement>('heading')

// The button that opens the dialog goes away with its row. While the dialog is open the page cannot take the focus, so it moves in afterClose.
function remove(book: string) {
  let removed = false
  confirm({
    title: `Delete "${book}"?`,
    okText: 'Delete',
    okType: 'danger',
    onOk: () => {
      books.value = books.value.filter((one) => one !== book)
      removed = true
    },
    afterClose: () => {
      if (removed) heading.value?.focus()
    },
  })
}
</script>

<template>
  <div class="max-w-md space-y-3 p-6">
    <h2 ref="heading" tabindex="-1" class="rounded-md text-base font-semibold text-ink focus:outline-2 focus:outline-offset-2 focus:outline-focus">Books: {{ books.length }}</h2>
    <ul class="divide-y divide-border">
      <li v-for="book in books" :key="book" class="flex items-center justify-between gap-3 py-2 text-sm text-ink">
        {{ book }}
        <i-button size="base" :aria-label="`Delete ${book}`" @click="remove(book)">Delete</i-button>
      </li>
    </ul>
  </div>
</template>
