<!--
  What it does: A round button that appears after the visitor has scrolled down and takes them back to the top of the page, with an optional ring showing how far they have read.
  How to use it: props threshold, progress, position, label; slots none; events none.
  Footprint: fixed, min-width 44px, height 44px.
  Needs: none.
  Docs: https://element.ispa.tech/components/back-to-top
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, computed } from 'vue'
import { observeScroll, scrollToTop } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IBackToTop' })

const props = defineProps({
  /** Pixels the visitor scrolls before the button appears. */
  threshold: { type: Number, default: 400 },
  /** Draw a ring that fills with the page progress. */
  progress: { type: Boolean, default: false },
  /** `end` or `start`: the side of the corner, in the reading direction. */
  position: { type: String, default: 'end' },
  /** Accessible name. Falls back to the string `ispa.back-to-top.label`. */
  label: { type: String, default: '' },
})

const config = useIspaConfig()
const shown = ref(false)
const read = ref(0)
const name = computed(() => props.label || config.t('ispa.back-to-top.label', 'Back to top'))
const dashoffset = computed(() => Math.round((1 - read.value) * 1000) / 10)
let stop: (() => void) | null = null

onMounted(() => {
  stop = observeScroll((state) => {
    shown.value = state.y > props.threshold
    read.value = state.progress
  })
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <button
    type="button"
    class="i-back-to-top fixed z-(--z-float) grid size-11 place-items-center rounded-full bg-surface text-ink shadow-lg inset-ring inset-ring-border-strong transition-[opacity,translate] duration-base ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[state=hidden]:pointer-events-none data-[state=hidden]:translate-y-2 data-[state=hidden]:opacity-0"
    :class="position === 'start' ? 'start-4 bottom-[calc(1rem+var(--ispa-float-offset-start,0px)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px)+var(--ispa-network-offset,0px))]' : 'end-4 bottom-[calc(1rem+var(--ispa-float-offset-end,0px)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px)+var(--ispa-network-offset,0px))]'"
    :data-state="shown ? 'shown' : 'hidden'"
    :tabindex="shown ? undefined : -1"
    :aria-hidden="shown ? undefined : 'true'"
    :aria-label="name"
    @click="scrollToTop"
  >
    <svg v-if="progress" data-part="ring" class="pointer-events-none absolute inset-0 size-full -rotate-90 rtl:rotate-90 rtl:-scale-x-100" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <circle cx="22" cy="22" r="20" pathLength="100" class="stroke-primary-mark" stroke-width="2" stroke-linecap="round" stroke-dasharray="100" data-part="ring-bar" :style="{ strokeDashoffset: dashoffset }" />
    </svg>
    <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 17a.75.75 0 01-.75-.75V5.612L5.29 9.77a.75.75 0 01-1.08-1.04l5.25-5.5a.75.75 0 011.08 0l5.25 5.5a.75.75 0 11-1.08 1.04l-3.96-4.158V16.25A.75.75 0 0110 17z" clip-rule="evenodd" /></svg>
  </button>
</template>
