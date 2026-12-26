<!--
  What it does: A thin bar fixed to the top or bottom of the window that fills as the visitor reads down the page or through one article.
  How to use it: props target, position, color; slots none; events none.
  Footprint: fluid, height 4px.
  Needs: none.
  Docs: https://element.ispa.tech/components/reading-progress
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { observeScroll } from '@ispa-tech/element-core'

defineOptions({ name: 'IReadingProgress' })

const props = defineProps({
  /** CSS selector of the article to measure; empty (or no match) measures the whole page. */
  target: { type: String, default: '' },
  /** `top` or `bottom` of the window. */
  position: { type: String, default: 'top' },
  /** `primary`, `info`, `success`, `warning` or `danger`. */
  color: { type: String, default: 'primary' },
})

const COLORS: Record<string, string> = { primary: 'bg-primary-mark', info: 'bg-info-mark', success: 'bg-success-mark', warning: 'bg-warning-mark', danger: 'bg-danger-mark' }
const read = ref(0)
const bar = computed(() => COLORS[props.color] ?? COLORS.primary)
let stop: (() => void) | null = null

function watchScroll() {
  stop?.()
  const el = props.target ? document.querySelector(props.target) : null
  stop = observeScroll((state) => (read.value = state.progress), el)
}
onMounted(watchScroll)
watch(() => props.target, watchScroll)
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div class="i-reading-progress pointer-events-none fixed inset-x-0 z-(--z-float) h-1" :class="position === 'bottom' ? 'bottom-[var(--ispa-banner-bottom,0px)]' : 'top-[var(--ispa-banner-top,0px)]'" aria-hidden="true">
    <div data-part="bar" class="h-full origin-left rtl:origin-right" :class="bar" :style="{ transform: `scaleX(${Math.round(read * 10000) / 10000})` }" />
  </div>
</template>
