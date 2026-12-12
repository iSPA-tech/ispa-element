<!--
  What it does: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
  How to use it: props icon, title, description; slots action; events none.
  Footprint: fluid.
  Needs: icon.
  Docs: https://element.ispa.io/components/empty
-->
<script setup lang="ts">
import { useIspaConfig } from '../config'
import IIcon from './i-icon.vue'

defineOptions({ name: 'IEmpty' })

defineProps({
  /** Name from the icon registry. */
  icon: { type: String, default: 'inbox-outline' },
  /** What is missing. Falls back to the string `ispa.empty.title`. */
  title: { type: String, default: '' },
  /** One sentence on why it is empty or what to do next. */
  description: { type: String, default: '' },
})

const config = useIspaConfig()
</script>

<template>
  <div class="i-empty flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
    <!-- The ring keeps an edge where the sunken surface equals the page background (dark theme). -->
    <span class="grid size-12 place-items-center rounded-full bg-surface-sunken text-ink-faint inset-ring inset-ring-border">
      <IIcon :icon="icon" :size="24" aria-hidden="true" />
    </span>
    <p class="text-sm font-medium text-ink" data-part="title">{{ title || config.t('ispa.empty.title', 'Nothing here yet') }}</p>
    <p v-if="description" class="max-w-prose text-sm text-ink-muted" data-part="description">{{ description }}</p>
    <div v-if="$slots.action" class="mt-2" data-part="action"><slot name="action" /></div>
  </div>
</template>
