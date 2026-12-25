<!--
  What it does: Bordered box that groups related content under an optional title bar.
  How to use it: props title, extra, size, bordered, loading, spotlight; slots default, title, extra; events none.
  Footprint: fluid, height bar at least 56px (38px small), padding 0 24px (0 12px small), title 16px semibold (14px small); body padding 24px (12px small); 8px radius, 1px border.
  Needs: skeleton.
  Docs: https://element.ispa.tech/components/card
-->
<script setup lang="ts">
import { computed, ref, useSlots, watchEffect } from 'vue'
import { cardRecipe, recipeClasses, trackPointer } from '@ispa-tech/element-core'
import ISkeleton from './i-skeleton.vue'

defineOptions({ name: 'ICard' })

const props = defineProps({
  /** Plain text. Put a heading element in the `title` slot when the card is a section of the page. */
  title: { type: String, default: '' },
  /** Text at the end of the title bar; the `extra` slot takes markup. */
  extra: { type: String, default: '' },
  /** The 0.x names. */
  size: { type: String, default: 'default' },
  bordered: { type: Boolean, default: true },
  /** Shows skeleton lines in place of the content. */
  loading: { type: Boolean, default: false },
  /** A soft light that follows the mouse over the card. Only with the expressive motion switch and a fine pointer. */
  spotlight: { type: Boolean, default: false },
})

const slots = useSlots()

const classes = computed(() => recipeClasses(cardRecipe, { size: props.size, bordered: props.bordered }))
const root = ref<HTMLElement | null>(null)
// The pointer position goes to `--x` and `--y` on the card while the option is on.
watchEffect(
  (onCleanup) => {
    if (props.spotlight && root.value) onCleanup(trackPointer(root.value))
  },
  { flush: 'post' },
)
// The option adds only classes under `expressive:` (plus the group marker, which has no style), so a card without the
// motion switch looks exactly as it does without the option.
const SPOTLIGHT_ROOT = 'group/card expressive:relative expressive:isolate expressive:overflow-hidden'
const hasHead = computed(() => !!(props.title || props.extra || slots.title || slots.extra))
</script>

<template>
  <div ref="root" class="i-card" :class="[classes.root, spotlight ? SPOTLIGHT_ROOT : null]" :aria-busy="loading ? 'true' : undefined">
    <div
      v-if="spotlight"
      data-part="spotlight"
      class="pointer-events-none absolute inset-0 -z-10 hidden rounded-[inherit] opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 expressive:pointer-fine:block"
      aria-hidden="true"
    >
      <div data-part="spotlight-glow" class="absolute top-0 left-0 size-64 rounded-full bg-primary/20 blur-3xl [translate:calc(var(--x,50%)_-_50%)_calc(var(--y,0px)_-_50%)]" />
      <div data-part="spotlight-ring" class="absolute inset-0 rounded-[inherit] border border-primary/60 [mask-image:radial-gradient(180px_circle_at_var(--x,50%)_var(--y,0px),#000,transparent)]" />
    </div>
    <div v-if="hasHead" :class="classes.parts.head" data-part="head">
      <div :class="classes.parts.title" data-part="title"><slot name="title">{{ title }}</slot></div>
      <div v-if="extra || slots.extra" :class="classes.parts.extra" data-part="extra"><slot name="extra">{{ extra }}</slot></div>
    </div>
    <div :class="classes.parts.body" data-part="body">
      <i-skeleton v-if="loading" :rows="4" />
      <slot v-else />
    </div>
  </div>
</template>
