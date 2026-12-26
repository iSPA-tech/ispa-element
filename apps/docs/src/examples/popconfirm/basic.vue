<script setup lang="ts">
import { ref } from 'vue'

const tags = ref(['Featured', 'Liturgy', 'Youth'])
const log = ref('Nothing yet')
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

async function rotate() {
  await wait(600)
  log.value = 'Secret rotated'
}
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="popconfirm-basic">
      <h2 id="popconfirm-basic" class="text-sm font-semibold">Confirm beside the button</h2>
      <p class="text-sm text-ink-muted">The focus moves to OK, or to Cancel when the action is destructive. Escape closes and returns the focus.</p>
      <ul class="space-y-2 pt-16">
        <li v-for="tag in tags" :key="tag" class="flex items-center gap-3">
          <i-badge variant="primary">{{ tag }}</i-badge>
          <i-popconfirm
            :title="`Delete the tag “${tag}”?`"
            description="Posts keep their other tags."
            ok-text="Delete"
            cancel-text="Keep"
            ok-type="danger"
            @confirm="((tags = tags.filter((t) => t !== tag)), (log = `Deleted ${tag}`))"
            @cancel="log = `Kept ${tag}`"
          >
            <i-button variant="danger" :aria-label="`Delete ${tag}`">Delete</i-button>
          </i-popconfirm>
        </li>
      </ul>
    </section>

    <section class="space-y-2" aria-labelledby="popconfirm-async">
      <h2 id="popconfirm-async" class="text-sm font-semibold">A promise keeps OK busy; disabled opens nothing</h2>
      <div class="flex flex-wrap gap-3">
        <i-popconfirm title="Rotate the gateway secret?" placement="bottomLeft" @confirm="rotate">
          <i-button>Rotate secret</i-button>
        </i-popconfirm>
        <i-popconfirm title="Never asked" disabled>
          <i-button @click="log = 'Ran without asking'">Run without asking</i-button>
        </i-popconfirm>
      </div>
      <p class="text-sm text-ink-muted" data-testid="log">Last answer: {{ log }}</p>
    </section>
  </div>
</template>
