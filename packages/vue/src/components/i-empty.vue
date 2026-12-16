<!--
  What it does: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
  How to use it: props icon, title, description, simple; slots action; events none.
  Footprint: fluid, height 130px with a title only: 100px image area, 8px gap and a 22px title, no vertical padding (the old admin empty state); simple 70px with a 40px image area, as the empty of a table.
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
  /** The small look of a table or a select: a 40px image area, 70px high with a title only. */
  simple: { type: Boolean, default: false },
})

const config = useIspaConfig()
</script>

<template>
  <div class="i-empty mx-2 flex flex-col items-center text-center expressive:animate-pop-in expressive:[animation-duration:240ms]">
    <!-- The ring keeps an edge where the sunken surface equals the page background (dark theme). -->
    <div class="mb-2 grid place-items-center" :class="simple ? 'h-10' : 'h-[100px]'" data-part="image">
      <span class="grid place-items-center rounded-full bg-surface-sunken text-ink-faint inset-ring inset-ring-border" :class="simple ? 'size-10' : 'size-12'">
        <IIcon :icon="icon" :size="simple ? 20 : 24" aria-hidden="true" />
      </span>
    </div>
    <p class="text-sm leading-[22px] font-medium text-ink" data-part="title">{{ title || config.t('ispa.empty.title', 'Nothing here yet') }}</p>
    <p v-if="description" class="max-w-prose text-sm leading-[22px] text-ink-muted" data-part="description">{{ description }}</p>
    <div v-if="$slots.action" class="mt-4" data-part="action"><slot name="action" /></div>
  </div>
</template>
