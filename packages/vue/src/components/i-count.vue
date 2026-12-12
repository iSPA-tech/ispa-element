<!--
  What it does: Formatted number that animates to a new value, by counting up or by rolling its digits like an odometer.
  How to use it: props value, mode, format, placeholder, duration; slots none; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/count
-->
<script setup lang="ts">
import { countUp, odometerDigits, readDuration, type CountUpHandle } from '@ispa-tech/element-core'
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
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
const finalText = computed(() => (props.value == null ? props.placeholder : formatter.value.format(props.value)))

// Count-up state: `shown` is the number on screen, which trails `value` while an animation runs.
const shown = ref<number | null>(props.value)
const animating = ref(false)
let run: CountUpHandle | null = null
let target = 0
let scale = 1

const decimals = (n: number) => {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot < 0 || s.includes('e') ? 0 : s.length - dot - 1
}

function stop() {
  run?.cancel()
  run = null
  animating.value = false
  shown.value = props.value
}

function onFrame(v: number) {
  // Steps keep the decimals of the two values, so an integer never shows decimals on the way.
  shown.value = v === target ? target : Math.round(v * scale) / scale
  animating.value = v !== target
}

watch(
  () => props.value,
  (next, prev) => {
    // First render, null on either side and odometer mode (moved by CSS) do not count.
    if (props.mode !== 'countup' || next == null || prev == null || !root.value) return stop()
    const max = formatter.value.resolvedOptions().maximumFractionDigits ?? 0
    scale = 10 ** Math.min(max, Math.max(decimals(prev), decimals(next)))
    target = next
    if (run && animating.value) return run.retarget(next)
    // readDuration returns 0 under reduced motion, and countUp then delivers the target synchronously.
    const duration = readDuration(root.value, `transition-duration-${props.duration}`)
    animating.value = true
    run = countUp({ from: shown.value ?? prev, to: next, duration, onFrame })
  },
)
watch(() => props.mode, stop)
onBeforeUnmount(() => run?.cancel())

const odometer = computed(() => props.mode === 'odometer' && props.value != null)
const columns = computed(() => (odometer.value ? odometerDigits(finalText.value) : []))
const text = computed(() => (shown.value == null ? props.placeholder : formatter.value.format(shown.value)))
// The visible part is hidden from assistive technology whenever it is not the final value as plain text.
const hidden = computed(() => odometer.value || animating.value)

// Literal class names so the Tailwind scanner finds them.
const durationClasses: Record<string, string> = {
  instant: 'duration-instant',
  fast: 'duration-fast',
  base: 'duration-base',
  slow: 'duration-slow',
  slower: 'duration-slower',
  slowest: 'duration-slowest',
}
const durationClass = computed(() => durationClasses[props.duration] ?? durationClasses.base)
</script>

<template>
  <span ref="root">
    <span
      data-part="value"
      :aria-hidden="hidden ? 'true' : undefined"
      :class="odometer ? 'inline-flex tabular-nums' : undefined"
    >
      <template v-if="odometer">
        <!-- Keyed from the right, so the units column stays the units column when the number grows. -->
        <template v-for="(c, i) in columns" :key="columns.length - i">
          <span v-if="c.digit === null" class="whitespace-pre">{{ c.char }}</span>
          <span v-else data-part="digit-column" class="h-[1lh] overflow-clip">
            <span
              class="flex flex-col translate-y-[calc(var(--d)*-1lh)] transition-[translate] ease-smooth motion-reduce:transition-none"
              :class="durationClass"
              :style="{ '--d': c.digit }"
            >
              <span v-for="n in 10" :key="n" class="h-[1lh]">{{ n - 1 }}</span>
            </span>
          </span>
        </template>
      </template>
      <template v-else>{{ text }}</template>
    </span>
    <span v-if="hidden" data-part="final-text" class="sr-only">{{ finalText }}</span>
  </span>
</template>
