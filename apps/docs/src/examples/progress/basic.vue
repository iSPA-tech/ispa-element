<script setup lang="ts">
import { ref } from 'vue'

const upload = ref(35)
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="progress-line">
      <h2 id="progress-line" class="text-sm font-semibold">Line</h2>
      <i-progress :percent="upload" aria-label="Upload" data-testid="upload" />
      <i-progress :percent="72" size="small" aria-label="Storage used" />
      <i-progress :percent="45" status="exception" aria-label="Import" />
      <i-progress :percent="60" stroke-color="warning" :show-info="false" aria-label="Quota" />
      <div class="flex flex-wrap gap-2">
        <i-button data-testid="more" @click="upload = Math.min(100, upload + 35)">Upload more</i-button>
        <i-button variant="ghost" @click="upload = 0">Start again</i-button>
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="progress-circle">
      <h2 id="progress-circle" class="text-sm font-semibold">Circle</h2>
      <div class="flex flex-wrap items-center gap-6">
        <i-progress type="circle" :percent="upload" aria-label="Upload, as a circle" />
        <i-progress type="circle" :percent="100" size="small" aria-label="Backup" />
        <i-progress type="circle" :percent="30" size="small" status="exception" aria-label="Sync" />
      </div>
    </section>
  </div>
</template>
