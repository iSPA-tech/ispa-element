<!-- The actions of one reader: in their own column on a wide screen, under the name on a phone. -->
<script setup lang="ts">
import { IButton } from '@ispa-tech/element-vue'
import { useRouter } from 'vue-router'
import type { ReaderRow } from '../data/api'
import { LOAN_LIMIT } from '../domain/rules'

defineProps<{ reader: ReaderRow }>()
defineEmits<{ edit: [] }>()
const router = useRouter()
</script>

<template>
  <div class="flex flex-wrap gap-2 md:flex-nowrap">
    <i-button size="sm" class="max-md:min-h-9" :disabled="reader.status === 'blocked' || reader.open >= LOAN_LIMIT" :aria-label="`Lend to ${reader.name}`" @click="router.push({ path: '/lend', query: { reader: reader.id } })">Lend</i-button>
    <i-button size="sm" class="max-md:min-h-9" :aria-label="`Edit ${reader.name}`" @click="$emit('edit')">Edit</i-button>
  </div>
</template>
