<!--
  What it does: A number with a title, formatted for the locale, with an optional prefix and suffix.
  How to use it: props title, value, precision, prefix, suffix, valueStyle; slots title, prefix, suffix; events none.
  Footprint: fluid.
  Needs: count.
  Docs: https://element.ispa.io/components/statistic
-->
<script setup lang="ts">
import { computed, type CSSProperties, type PropType } from 'vue'
import ICount from './i-count.vue'

defineOptions({ name: 'IStatistic' })

const props = defineProps({
  /** Caption over the value. The `title` slot overrides it. */
  title: { type: String, default: '' },
  /** A number is formatted for the locale; any other text is shown as it is. */
  value: { type: [Number, String] as PropType<number | string | null>, default: 0 },
  /** Number of decimals. Left out, the value keeps the decimals it has (three at most). */
  precision: { type: Number, default: undefined },
  prefix: { type: String, default: '' },
  suffix: { type: String, default: '' },
  /** Style of the value, as in ant-design. */
  valueStyle: { type: Object as PropType<CSSProperties>, default: undefined },
})

/** The value as a number, or null when it is empty or not numeric. */
const numeric = computed(() => {
  if (props.value === null || props.value === '') return null
  const n = Number(props.value)
  return Number.isFinite(n) ? n : null
})
const format = computed<Intl.NumberFormatOptions>(() => (props.precision === undefined ? {} : { minimumFractionDigits: props.precision, maximumFractionDigits: props.precision }))
</script>

<template>
  <div class="i-statistic">
    <div v-if="title || $slots.title" class="mb-1 text-sm text-ink-muted" data-part="title"><slot name="title">{{ title }}</slot></div>
    <div class="flex flex-wrap items-baseline gap-x-1 text-2xl font-semibold text-ink tabular-nums" :style="valueStyle" data-part="value">
      <span v-if="prefix || $slots.prefix" data-part="prefix"><slot name="prefix">{{ prefix }}</slot></span>
      <!-- Counts to a new value when it changes; never on first render, and not under reduced motion. -->
      <ICount v-if="numeric !== null" :value="numeric" :format="format" />
      <span v-else>{{ value }}</span>
      <span v-if="suffix || $slots.suffix" class="text-base font-medium" data-part="suffix"><slot name="suffix">{{ suffix }}</slot></span>
    </div>
  </div>
</template>
