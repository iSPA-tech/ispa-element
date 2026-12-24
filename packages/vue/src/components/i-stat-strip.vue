<!--
  What it does: One bordered band of stat tiles separated by hairlines, for overview pages.
  How to use it: props cols; slots default; events none.
  Footprint: fluid.
  Needs: stat-tile.
  Docs: https://element.ispa.io/components/stat-strip
-->
<script setup lang="ts">
/**
 * Compact band of `i-stat-tile` cells for overview pages: one container, hairline dividers, no per-figure cards.
 * Tiles inside drop their own border and radius.
 */
import { recipeClasses, statStripRecipe } from '@ispa-tech/element-core'
import { computed, provide } from 'vue'

defineOptions({ name: 'IStatStrip' })

const props = defineProps({
  /** Columns at the widest breakpoint (2-6); match the number of tiles so no empty cell shows. */
  cols: { type: Number, default: 6 },
})

// One bordered band separated by hairlines: each cell draws its right and bottom edge, and the strip clips the
// outer ones. (No comment at the template root: it would make the root a fragment and stop attribute fallthrough.)
provide('iStatStrip', true)

// Static class strings so the Tailwind scanner keeps them.
// On the two-column phone layout an odd last tile spans both columns, so no empty cell is left in the band.
const ODD_LAST = '[&>:last-child:nth-child(odd)]:col-span-2'
const ODD: Record<number, string> = {
  4: `${ODD_LAST} lg:[&>:last-child:nth-child(odd)]:col-span-1`,
  5: `${ODD_LAST} sm:[&>:last-child:nth-child(odd)]:col-span-1`,
  6: `${ODD_LAST} sm:[&>:last-child:nth-child(odd)]:col-span-1`,
}
const classes = computed(() => {
  const cols = [2, 3, 4, 5, 6].includes(props.cols) ? props.cols : 6
  return [recipeClasses(statStripRecipe, { cols: `cols-${cols}` }).root, ODD[cols]]
})
</script>

<template>
  <div class="i-stat-strip" :class="classes" data-testid="stat-strip">
    <slot />
  </div>
</template>
