<!--
  What it does: Line between sections, optionally with a short text in it, or a vertical line between inline items.
  How to use it: props type, orientation, dashed; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/divider
-->
<script setup lang="ts">
defineOptions({ name: 'IDivider' })

defineProps({
  type: { type: String, default: 'horizontal' },
  /** Where the text sits on a horizontal divider. */
  orientation: { type: String, default: 'center' },
  dashed: { type: Boolean, default: false },
})

// With text there is no `role="separator"`: what is inside a separator is not read out, and the text must be.
// With text, the two lines are the pseudo-elements beside it. Literal class names so the Tailwind scanner finds
// them: the side next to the text is short, the other takes the rest.
const SIDES: Record<string, string> = {
  left: 'before:w-[5%] before:flex-none after:flex-1',
  center: 'before:flex-1 after:flex-1',
  right: 'before:flex-1 after:w-[5%] after:flex-none',
}
</script>

<template>
  <span
    v-if="type === 'vertical'"
    class="i-divider mx-2 inline-block h-[0.9em] border-l border-border align-middle"
    :class="dashed ? 'border-dashed' : null"
    role="separator"
    aria-orientation="vertical"
  />
  <div
    v-else-if="$slots.default"
    class="i-divider my-4 flex items-center gap-4 text-base font-medium text-ink before:border-t before:border-border after:border-t after:border-border"
    :class="[Object.hasOwn(SIDES, orientation) ? SIDES[orientation] : SIDES.center, dashed ? 'border-dashed before:border-dashed after:border-dashed' : null]"
    :data-orientation="Object.hasOwn(SIDES, orientation) ? orientation : 'center'"
  >
    <span data-part="text"><slot /></span>
  </div>
  <div v-else class="i-divider my-6 border-t border-border" :class="dashed ? 'border-dashed' : null" role="separator" />
</template>
