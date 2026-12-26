<!--
  What it does: Count or dot on the corner of an element, or a status dot with a text.
  How to use it: props count, dot, overflowCount, showZero, status, text, numberStyle, offset, label; slots default; events none.
  Footprint: fixed, height 20px count, 6px dot.
  Needs: none.
  Docs: https://element.ispa.tech/components/badge-count
-->
<script setup lang="ts">
import { badgeCountRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, useSlots, type CSSProperties, type PropType } from 'vue'

defineOptions({ name: 'IBadgeCount' })

const props = defineProps({
  count: { type: [Number, String] as PropType<number | string | null>, default: null },
  /** A small dot in place of the number. */
  dot: { type: Boolean, default: false },
  /** Above this, the count shows as `99+`. */
  overflowCount: { type: Number, default: 99 },
  showZero: { type: Boolean, default: false },
  /** A coloured dot before `text`, inline. */
  status: { type: String, default: '' },
  text: { type: String, default: '' },
  /** What a screen reader hears in place of the number or the dot, for example `3 unread messages`. */
  label: { type: String, default: '' },
  /** Style of the count. */
  numberStyle: { type: Object as PropType<CSSProperties>, default: undefined },
  /** `[x, y]` in pixels, from the top right corner. */
  offset: { type: Array as unknown as PropType<[number, number]>, default: undefined },
})

const slots = useSlots()

const wraps = computed(() => Boolean(slots.default))
const shown = computed(() => {
  const n = Number(props.count)
  if (props.count === null || props.count === '') return null
  if (Number.isNaN(n)) return String(props.count)
  if (n === 0 && !props.showZero) return null
  return n > props.overflowCount ? `${props.overflowCount}+` : String(n)
})
const classes = computed(() =>
  recipeClasses(badgeCountRecipe, {
    kind: props.status ? 'inline' : 'corner',
    status: props.status || false,
    wraps: wraps.value,
  }),
)
const place = computed<CSSProperties>(() => (wraps.value && props.offset ? { marginRight: `${-props.offset[0]}px`, marginTop: `${props.offset[1]}px` } : {}))
</script>

<template>
  <span v-if="status" class="i-badge-count" :class="classes.root">
    <span :class="classes.parts.status" aria-hidden="true" data-part="status" />
    <span v-if="text" :class="classes.parts.text" data-part="text">{{ text }}</span>
    <span v-if="label" :class="classes.parts.label" data-part="label">{{ label }}</span>
  </span>
  <span v-else class="i-badge-count" :class="classes.root">
    <slot />
    <span v-if="dot" :class="classes.parts.dot" :style="place" :aria-hidden="label ? 'true' : undefined" data-part="dot" />
    <span v-else-if="shown !== null" :class="classes.parts.count" :style="[place, numberStyle]" :aria-hidden="label ? 'true' : undefined" data-part="count">
      {{ shown }}
    </span>
    <span v-if="label && (dot || shown !== null)" :class="classes.parts.label" data-part="label">{{ label }}</span>
  </span>
</template>
