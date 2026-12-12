<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(true)
</script>

<template>
  <div class="max-w-2xl space-y-6 p-6">
    <i-box>
      <h2 class="text-sm font-semibold">Article</h2>
      <i-skeleton :loading="loading" :lines="4">
        <p class="text-sm">
          The quarterly report is ready. Revenue grew in every region, and support tickets fell by a fifth after
          the new help centre opened. The full figures are in the attached sheet.
        </p>
      </i-skeleton>
    </i-box>

    <i-box>
      <h2 class="text-sm font-semibold">Comment, with an avatar</h2>
      <i-skeleton :loading="loading" avatar :lines="2">
        <div class="flex items-start gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary-ink" aria-hidden="true">TN</span>
          <div class="min-w-0 text-sm">
            <p class="font-medium">Trang Nguyen</p>
            <p class="text-ink-muted">Thanks, this answers my question.</p>
          </div>
        </div>
      </i-skeleton>
    </i-box>

    <i-box>
      <h2 class="text-sm font-semibold">Always loading</h2>
      <i-skeleton />
    </i-box>

    <i-button @click="loading = !loading">{{ loading ? 'Show the content' : 'Show the skeleton' }}</i-button>
  </div>
</template>
