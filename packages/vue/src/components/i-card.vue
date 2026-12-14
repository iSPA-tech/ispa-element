<!--
  What it does: Bordered box that groups related content under an optional title bar.
  How to use it: props title, extra, size, bordered, loading; slots default, title, extra; events none.
  Footprint: fluid, height bar at least 56px (38px small), padding 0 24px (0 12px small), title 16px semibold (14px small); body padding 24px (12px small); 8px radius, 1px border.
  Needs: skeleton.
  Docs: https://element.ispa.io/components/card
-->
<script setup lang="ts">
import { computed, useSlots } from 'vue'
import ISkeleton from './i-skeleton.vue'

defineOptions({ name: 'ICard' })

const props = defineProps({
  /** Plain text. Put a heading element in the `title` slot when the card is a section of the page. */
  title: { type: String, default: '' },
  /** Text at the end of the title bar; the `extra` slot takes markup. */
  extra: { type: String, default: '' },
  /** ant-design's own names. */
  size: { type: String, default: 'default' },
  bordered: { type: Boolean, default: true },
  /** Shows skeleton lines in place of the content. */
  loading: { type: Boolean, default: false },
})

const slots = useSlots()

// Literal class names so the Tailwind scanner finds them. ant-design: the bar is at least 56px (38px small) with
// 24px (12px) at the sides, the title is 16px semibold (14px), the body has 24px (12px) of padding.
const SIZES: Record<string, { head: string; title: string; body: string }> = {
  default: { head: 'min-h-14 px-6', title: 'text-base', body: 'p-6' },
  small: { head: 'min-h-[38px] px-3', title: 'text-sm', body: 'p-3' },
}
const sizeClass = computed(() => SIZES[props.size] ?? SIZES.default!)
const hasHead = computed(() => !!(props.title || props.extra || slots.title || slots.extra))
</script>

<template>
  <div class="i-card rounded-lg bg-surface text-ink expressive:transition-transform expressive:duration-fast expressive:ease-smooth expressive:hover:-translate-y-0.5 depth:rounded-(--radius-card-x) depth:shadow-soft" :class="bordered ? 'border border-border' : null" :aria-busy="loading ? 'true' : undefined">
    <div v-if="hasHead" class="flex items-center border-b border-border" :class="sizeClass.head" data-part="head">
      <div class="min-w-0 flex-1 truncate font-semibold" :class="sizeClass.title" data-part="title"><slot name="title">{{ title }}</slot></div>
      <div v-if="extra || slots.extra" class="ms-auto ps-4 text-sm font-normal" data-part="extra"><slot name="extra">{{ extra }}</slot></div>
    </div>
    <div :class="sizeClass.body" data-part="body">
      <i-skeleton v-if="loading" :rows="4" />
      <slot v-else />
    </div>
  </div>
</template>
