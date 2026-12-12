<script setup lang="ts">
import { computed, ref } from 'vue'

const handled = ref(false)

// Routes are plain paths here because this page has no router; in an application they are route names.
const all = [
  { key: 'posts_pending', route: '/?example=button/variants', count: 12, label: 'Posts awaiting review' },
  {
    key: 'core_backup_problem',
    route: '/?example=stat-tile/basic',
    count: true,
    tone: 'danger',
    label: 'Backups failing',
    description: 'The last successful backup is three days old.',
    action: 'Check backups',
    primary: true,
  },
  { key: 'comments_pending', route: '/?example=count/countup', count: 4, label: 'Comments awaiting review' },
  { key: 'orders_processing', route: '/?example=stat-tile/strip', count: 27, label: 'Orders in progress', action: 'Open orders' },
  // No label: the row falls back to the key in words until the application translates it.
  { key: 'tokens_never_expire', route: '/?example=icon/basic', count: 2 },
  // A zero count is not shown.
  { key: 'contacts_unread', route: '/?example=box/basic', count: 0, label: 'Unread contact messages' },
]
const items = computed(() => (handled.value ? [] : all))
</script>

<template>
  <div class="space-y-4 p-6">
    <i-attention-strip :items="items" />
    <p v-if="handled" class="text-sm text-ink-muted">Nothing needs attention, so the panel is not rendered.</p>

    <section class="space-y-2" aria-labelledby="attention-max">
      <h2 id="attention-max" class="text-sm font-semibold">Capped at two rows with max</h2>
      <i-attention-strip :items="all" :max="2" />
    </section>

    <i-button @click="handled = !handled">{{ handled ? 'Bring the items back' : 'Handle everything' }}</i-button>
  </div>
</template>
