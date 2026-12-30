<script setup lang="ts">
// One map from the status of one domain to a word and a colour, used everywhere that status is shown.
import { ITag } from '@ispa-tech/element-vue'

const badges = {
  active: { label: 'Active', color: 'success' },
  invited: { label: 'Invited', color: 'warning' },
  blocked: { label: 'Blocked', color: 'error' },
} as const

defineProps<{ status: string }>()
/** The server may send a status this build does not know yet. */
const badge = (status: string) => (Object.hasOwn(badges, status) ? badges[status as keyof typeof badges] : { label: status || 'Unknown', color: 'default' })
</script>

<template>
  <ITag :color="badge(status).color" class="self-start">{{ badge(status).label }}</ITag>
</template>
