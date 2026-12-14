<!--
  What it does: Count or dot on the corner of an element, or a status dot with a text.
  How to use it: props count, dot, overflowCount, showZero, status, text, numberStyle, offset; slots default; events none.
  Footprint: fixed, height 20px count, 6px dot.
  Needs: none.
  Docs: https://element.ispa.io/components/badge-count
-->
<script setup lang="ts">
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
  /** Style of the count, as in ant-design. */
  numberStyle: { type: Object as PropType<CSSProperties>, default: undefined },
  /** `[x, y]` in pixels, from the top right corner. */
  offset: { type: Array as unknown as PropType<[number, number]>, default: undefined },
})

const slots = useSlots()

// Literal class names so the Tailwind scanner finds them.
const STATUS: Record<string, string> = {
  success: 'bg-success',
  processing: 'bg-info',
  default: 'bg-ink-faint',
  error: 'bg-danger',
  warning: 'bg-warning',
}
// On the corner of the wrapped element, with a ring in the surface colour so it reads on any content.
const CORNER = 'absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 ring-1 ring-surface'

const wraps = computed(() => Boolean(slots.default))
const label = computed(() => {
  const n = Number(props.count)
  if (props.count === null || props.count === '') return null
  if (Number.isNaN(n)) return String(props.count)
  if (n === 0 && !props.showZero) return null
  return n > props.overflowCount ? `${props.overflowCount}+` : String(n)
})
const place = computed<CSSProperties>(() => (wraps.value && props.offset ? { marginRight: `${-props.offset[0]}px`, marginTop: `${props.offset[1]}px` } : {}))
</script>

<template>
  <span v-if="status" class="i-badge-count inline-flex items-center gap-2 align-middle">
    <span class="size-1.5 shrink-0 rounded-full" :class="STATUS[status] ?? STATUS.default" aria-hidden="true" data-part="status" />
    <span v-if="text" class="text-sm text-ink" data-part="text">{{ text }}</span>
  </span>
  <span v-else class="i-badge-count relative inline-flex align-middle">
    <slot />
    <span v-if="dot" class="size-1.5 rounded-full bg-danger" :class="wraps ? CORNER : null" :style="place" data-part="dot" />
    <span
      v-else-if="label !== null"
      class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-medium text-white tabular-nums"
      :class="wraps ? CORNER : null"
      :style="[place, numberStyle]"
      data-part="count"
    >
      {{ label }}
    </span>
  </span>
</template>
