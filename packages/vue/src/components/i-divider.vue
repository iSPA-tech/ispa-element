<!--
  What it does: Line between sections, optionally with a short text in it, or a vertical line between inline items.
  How to use it: props type, orientation, dashed; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/divider
-->
<script setup lang="ts">
import { dividerRecipe, recipeClasses, recipeValue } from '@ispa-tech/element-core'
import { computed } from 'vue'

defineOptions({ name: 'IDivider' })

const props = defineProps({
  type: { type: String, default: 'horizontal' },
  /** Where the text sits on a horizontal divider. */
  orientation: { type: String, default: 'center' },
  dashed: { type: Boolean, default: false },
})

// With text there is no `role="separator"`: what is inside a separator is not read out, and the text must be.
const classesOf = (look: string, orientation: string | false = false) => recipeClasses(dividerRecipe, { look: props.dashed ? `${look}-dashed` : look, orientation }).root
const side = computed(() => recipeValue(dividerRecipe, 'orientation', props.orientation))
</script>

<template>
  <span
    v-if="type === 'vertical'"
    class="i-divider"
    :class="classesOf('upright')"
    role="separator"
    aria-orientation="vertical"
  />
  <div
    v-else-if="$slots.default"
    class="i-divider"
    :class="classesOf('labelled', side)"
    :data-orientation="side"
  >
    <span data-part="text"><slot /></span>
  </div>
  <div v-else class="i-divider" :class="classesOf('rule')" role="separator" />
</template>
