<!--
  What it does: Formatted number that animates to a new value, by counting up or by rolling its digits like an odometer.
  How to use it: props value, mode, format, placeholder, duration; slots none; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/count
-->
<script setup lang="ts">
import { countRecipe, odometerDigits, recipeClasses } from '@ispa-tech/element-core'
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
  /** Duration token name: `base` reads `--transition-duration-base`. */
  duration: { type: String, default: 'base' },
})

const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)

const formatter = computed(() => new Intl.NumberFormat(config.locale(), props.format))
// Only a finite number is a value; anything else shows the placeholder, as in Alpine.
const amount = computed(() => (Number.isFinite(props.value) ? props.value! : null))
const finalText = computed(() => (amount.value == null ? props.placeholder : formatter.value.format(amount.value)))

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
const text = computed(() => (shown.value == null ? props.placeholder : formatter.value.format(shown.value)))
// The visible part is hidden from assistive technology whenever it is not the final value as plain text.
const hidden = computed(() => odometer.value || animating.value)

const classes = computed(() => recipeClasses(countRecipe, { duration: props.duration, odometer: odometer.value }))
</script>

<template>
  <span ref="root" :class="classes.root">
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
    <span v-if="hidden" data-part="final-text" :class="classes.parts.final">{{ finalText }}</span>
  </span>
</template>
