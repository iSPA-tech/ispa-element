<!--
  What it does: The site's header, stuck to the top of the window, that slides away while the visitor scrolls down and comes back as soon as they scroll up.
  How to use it: props hide, offset, elevate, as; slots default; events none.
  Footprint: fluid, height the height of its content; it keeps its place in the page flow.
  Needs: none.
  Docs: https://element.ispa.tech/components/sticky-header
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { watchEdgeOffset, watchStickyHeader, type HeaderState } from '@ispa-tech/element-core'

defineOptions({ name: 'IStickyHeader' })

const props = defineProps({
  /** Slide away while scrolling down and come back on the way up. */
  hide: { type: Boolean, default: true },
  /** Pixels from the top before hiding is allowed. */
  offset: { type: Number, default: 64 },
  /** A bottom border and soft shadow once the page has scrolled. */
  elevate: { type: Boolean, default: true },
  /** The element to render. */
  as: { type: String, default: 'header' },
})

const root = ref<HTMLElement | null>(null)
const state = ref<HeaderState>('top')
let stop: (() => void) | null = null

function start() {
  stop?.()
  stop = root.value ? watchStickyHeader(root.value, { hide: props.hide, offset: props.offset }, (next) => (state.value = next)) : null
}
// Its height while it shows, for a sticky element under it such as the chips of a table of contents.
let stopOffset: (() => void) | null = null
onMounted(() => {
  start()
  if (root.value) stopOffset = watchEdgeOffset(root.value, '--ispa-header-offset')
})
watch(() => [props.hide, props.offset], start)
onBeforeUnmount(() => {
  stop?.()
  stopOffset?.()
})
</script>

<template>
  <component
    :is="as"
    ref="root"
    class="i-sticky-header sticky top-[var(--ispa-banner-top,0px)] z-(--z-sticky) bg-surface transition-[translate] duration-base ease-standard data-[state=hidden]:-translate-y-full data-[state=hidden]:focus-within:translate-y-0"
    :class="elevate ? 'border-b border-transparent not-data-[state=top]:border-border not-data-[state=top]:shadow-md' : ''"
    :data-state="state"
  >
    <slot />
  </component>
</template>
