<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="popover-basic">
      <h2 id="popover-basic" class="text-sm font-semibold">Hover, click and focus</h2>
      <div class="flex flex-wrap items-center gap-3 pt-16">
        <i-popover trigger="hover" title="Columns" placement="bottomLeft">
          <template #content><p>Choose which columns the table shows.</p></template>
          <i-button>Hover</i-button>
        </i-popover>
        <i-popover v-model="open" trigger="click" title="Filters" placement="bottomLeft">
          <template #content>
            <div class="space-y-2">
              <p>Only posts that are published.</p>
              <i-button size="xs" @click="open = false">Close</i-button>
            </div>
          </template>
          <i-button>Click</i-button>
        </i-popover>
        <i-popover trigger="focus" placement="bottomLeft">
          <template #content>Shown while the field has the focus.</template>
          <i-input class="w-48" placeholder="Focus me" aria-label="Focus me" />
        </i-popover>
        <span class="text-sm text-ink-muted" data-testid="state">{{ open ? 'open' : 'closed' }}</span>
      </div>
    </section>
  </div>
</template>
