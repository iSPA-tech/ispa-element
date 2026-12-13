<script setup lang="ts">
import { ref } from 'vue'

const pinned = ref(false)
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tooltip-basic">
      <h2 id="tooltip-basic" class="text-sm font-semibold">Hover or focus</h2>
      <p class="text-sm text-ink-muted">The tooltip adds no element around its trigger. It opens on hover after a short delay and at once on keyboard focus.</p>
      <div class="flex flex-wrap items-center gap-3 pt-8">
        <i-tooltip title="Copy the link to this post">
          <i-button>Copy link</i-button>
        </i-tooltip>
        <i-tooltip title="Opens below when there is room" placement="bottom">
          <i-button>Below</i-button>
        </i-tooltip>
        <i-tooltip placement="right">
          <template #title>Markup works too: <strong>3 of 10</strong> seats used</template>
          <i-button variant="ghost">With markup</i-button>
        </i-tooltip>
        <i-tooltip title="Shown on a link as well">
          <a class="text-sm text-primary-ink underline" href="/?example=button/variants">A link</a>
        </i-tooltip>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="tooltip-disabled">
      <h2 id="tooltip-disabled" class="text-sm font-semibold">Disabled trigger</h2>
      <p class="text-sm text-ink-muted">A disabled button gets no events, so the tooltip gives it a focusable wrapper: the reason can be read by pointer and by keyboard.</p>
      <div class="pt-8">
        <i-tooltip title="Only the site owner can delete the site">
          <i-button variant="danger" disabled>Delete the site</i-button>
        </i-tooltip>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="tooltip-open">
      <h2 id="tooltip-open" class="text-sm font-semibold">Controlled</h2>
      <div class="flex flex-wrap items-center gap-3 pt-8">
        <i-tooltip v-model:open="pinned" title="Pinned from outside">
          <i-badge variant="info">Status</i-badge>
        </i-tooltip>
        <i-button data-testid="pin" @click="pinned = !pinned">{{ pinned ? 'Hide the tooltip' : 'Show the tooltip' }}</i-button>
      </div>
    </section>
  </div>
</template>
