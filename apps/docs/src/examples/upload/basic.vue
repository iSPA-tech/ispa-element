<script setup lang="ts">
import { computed, ref } from 'vue'

// The gate answers /api/upload itself; a real page points `action` at its own endpoint.
const photos = ref<Array<{ name: string; status?: string }>>([])
const sheet = ref<Array<{ name: string; status?: string }>>([])
const quick = ref<Array<{ name: string; status?: string }>>([])
const keepBack = () => false // the page sends the file itself
const names = (list: Array<{ name: string; status?: string }>) => list.map((f) => `${f.name} ${f.status ?? 'waiting'}`).join(', ')
// Files that exist already: one is done, one failed.
const existing = ref([
  { uid: 'e1', name: 'brochure.pdf', status: 'done', url: '/files/brochure.pdf' },
  { uid: 'e2', name: 'huge.png', status: 'error', error: { message: 'File is too large' } },
])
const photoSummary = computed(() => names(photos.value))
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="up-drag">
      <h2 id="up-drag" class="text-sm font-semibold">Drop zone, with pictures</h2>
      <i-upload v-model:file-list="photos" dragger multiple action="/api/upload" accept=".png,.txt" list-type="picture" :data="{ folder: 'images' }" data-testid="photos">
        <p class="font-medium">Drop files here or press Enter to choose</p>
        <p class="text-xs text-ink-muted">PNG or text, one request each</p>
      </i-upload>
      <p class="text-sm text-ink-muted" data-testid="photos-value">Photos: {{ photoSummary }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="up-import">
      <h2 id="up-import" class="text-sm font-semibold">A button, one file, kept for the page to send</h2>
      <i-upload v-model:file-list="sheet" :max-count="1" accept=".csv,.xlsx" :before-upload="keepBack" data-testid="sheet">
        <i-button>Select a file</i-button>
      </i-upload>
      <p class="text-sm text-ink-muted" data-testid="sheet-value">Sheet: {{ names(sheet) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="up-existing">
      <h2 id="up-existing" class="text-sm font-semibold">Files that exist already</h2>
      <i-upload v-model:file-list="existing" data-testid="existing">
        <i-button>Add another</i-button>
      </i-upload>
    </section>

    <section class="space-y-2" aria-labelledby="up-quick">
      <h2 id="up-quick" class="text-sm font-semibold">A button with no list</h2>
      <i-upload v-model:file-list="quick" action="/api/upload" :show-upload-list="false" data-testid="quick">
        <i-button>Upload an image</i-button>
      </i-upload>
      <p class="text-sm text-ink-muted" data-testid="quick-value">Quick: {{ names(quick) }}</p>
    </section>
  </div>
</template>
