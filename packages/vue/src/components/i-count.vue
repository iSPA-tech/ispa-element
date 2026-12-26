<!--
  What it does: Formatted number that animates to a new value, by counting up or by rolling its digits like an odometer.
  How to use it: props value, mode, format, placeholder, duration, compact; slots none; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/count
-->
<script setup lang="ts">
import { compactNumber, countRecipe, odometerDigits, recipeClasses } from '@ispa-tech/element-core'
import { computed, ref, watch, type PropType } from 'vue'
import { useCountUp } from '../composables/count-up'
import { useExpressiveMotion } from '../composables/expressive'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ICount' })

const props = defineProps({
  value: { type: Number as PropType<number | null>, default: null },
  mode: { type: String as PropType<'countup' | 'odometer'>, default: 'countup' },
  format: { type: Object as PropType<Intl.NumberFormatOptions>, default: () => ({}) },
  placeholder: { type: String, default: '—' },
  /** Shorten a number from one million up, as the stat tile does; the full one is read out and shown on focus or tap. */
  compact: { type: Boolean, default: false },
  /** Duration token name: `base` reads `--transition-duration-base`. */
  duration: { type: String, default: 'base' },
})

const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)

const formatter = computed(() => new Intl.NumberFormat(config.locale(), props.format))
// Only a finite number is a value; anything else shows the placeholder, as in Alpine.
const amount = computed(() => (Number.isFinite(props.value) ? props.value! : null))
const format = (n: number) =>
  props.compact && compactNumber(n).notation
    ? new Intl.NumberFormat(config.locale(), { ...props.format, ...compactNumber(n) }).format(n)
    : formatter.value.format(n)
const finalText = computed(() => (amount.value == null ? props.placeholder : format(amount.value)))
const fullText = computed(() => (amount.value == null ? props.placeholder : formatter.value.format(amount.value)))
const shortened = computed(() => finalText.value !== fullText.value)

// Under the expressive layer the number counts up once when it first scrolls into view (odometer mode has its own roll).
const expressive = useExpressiveMotion(() => root.value)
const { shown, animating, stop } = useCountUp({
  intro: () => expressive.value && props.mode === 'countup',
  value: () => amount.value,
  el: root,
  duration: () => props.duration,
  // Odometer digits are moved by CSS, not counted.
  enabled: () => props.mode === 'countup',
  maxDecimals: () => formatter.value.resolvedOptions().maximumFractionDigits ?? 0,
})
watch(() => props.mode, stop)

const odometer = computed(() => props.mode === 'odometer' && amount.value != null)
const columns = computed(() => (odometer.value ? odometerDigits(finalText.value) : []))
const text = computed(() => (shown.value == null ? props.placeholder : format(shown.value)))
// The visible part is hidden from assistive technology whenever it is not the final value as plain text.
const hidden = computed(() => odometer.value || animating.value || shortened.value)

const classes = computed(() => recipeClasses(countRecipe, { duration: props.duration, odometer: odometer.value, shortened: shortened.value }))
</script>

<template>
  <span ref="root" :class="classes.root" :title="shortened ? fullText : undefined" :tabindex="shortened ? 0 : undefined">
    <span
      data-part="value"
      :aria-hidden="hidden ? 'true' : undefined"
      :class="classes.parts.value || undefined"
    >
      <template v-if="odometer">
        <!-- Keyed from the right, so the units column stays the units column when the number grows. -->
        <template v-for="(c, i) in columns" :key="columns.length - i">
          <span v-if="c.digit === null" :class="classes.parts.still">{{ c.char }}</span>
          <span v-else data-part="digit-column" :class="classes.parts.column">
            <span
              :class="classes.parts.strip"
              :style="{ '--d': c.digit }"
            >
              <span v-for="n in 10" :key="n" :class="classes.parts.cell">{{ n - 1 }}</span>
            </span>
          </span>
        </template>
      </template>
      <template v-else>{{ text }}</template>
    </span>
    <span v-if="hidden" data-part="final-text" :class="classes.parts.final">{{ fullText }}</span>
    <span v-if="shortened" data-part="exact" :class="classes.parts.exact" aria-hidden="true">{{ fullText }}</span>
  </span>
</template>
