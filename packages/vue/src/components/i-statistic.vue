<!--
  What it does: A number with a title, formatted for the locale, with an optional prefix and suffix.
  How to use it: props title, value, precision, prefix, suffix, valueStyle, compact; slots title, prefix, suffix; events none.
  Footprint: fluid.
  Needs: count.
  Docs: https://element.ispa.tech/components/statistic
-->
<script setup lang="ts">
import { recipeClasses, statisticRecipe } from '@ispa-tech/element-core'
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
  /** Shorten a number from one million up (see `count`). */
  compact: { type: Boolean, default: false },
  /** Style of the value. */
  valueStyle: { type: Object as PropType<CSSProperties>, default: undefined },
})

const classes = recipeClasses(statisticRecipe)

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
    <div v-if="title || $slots.title" :class="classes.parts.title" data-part="title"><slot name="title">{{ title }}</slot></div>
    <div :class="classes.parts.value" :style="valueStyle" data-part="value">
      <span v-if="prefix || $slots.prefix" :class="classes.parts.prefix || undefined" data-part="prefix"><slot name="prefix">{{ prefix }}</slot></span>
      <!-- Counts to a new value when it changes; never on first render, and not under reduced motion. -->
      <ICount v-if="numeric !== null" :value="numeric" :format="format" :compact="compact" />
      <span v-else :class="classes.parts.text || undefined">{{ value }}</span>
      <span v-if="suffix || $slots.suffix" :class="classes.parts.suffix" data-part="suffix"><slot name="suffix">{{ suffix }}</slot></span>
    </div>
  </div>
</template>
