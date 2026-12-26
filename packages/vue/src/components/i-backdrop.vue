<!--
  What it does: A decorative pattern behind a section, either a line grid, a dot grid or soft aurora colour, with an optional fade.
  How to use it: props variant, fade, color; slots none; events none.
  Footprint: fluid, height fills the positioned parent; adds no height of its own.
  Needs: none.
  Docs: https://element.ispa.tech/components/backdrop
-->
<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'IBackdrop' })

const props = defineProps({
  /** `grid`, `dots` or `aurora`. */
  variant: { type: String, default: 'grid' },
  /** `none`, `bottom` (fades toward the bottom edge) or `radial` (clear in the centre, so text there stays clean). */
  fade: { type: String, default: 'radial' },
  /** `primary` or `neutral`. */
  color: { type: String, default: 'neutral' },
})

// Literal class names so the Tailwind scanner finds them.
const FADES: Record<string, string> = {
  none: '',
  bottom: '[mask-image:linear-gradient(to_bottom,#000_40%,transparent)]',
  radial: '[mask-image:radial-gradient(ellipse_at_center,transparent_25%,#000_80%)]',
}
const PATTERNS: Record<string, Record<string, string>> = {
  grid: {
    neutral: 'bg-[image:linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-size-[48px_48px]',
    primary: 'bg-[image:linear-gradient(to_right,color-mix(in_oklab,var(--color-primary)_25%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--color-primary)_25%,transparent)_1px,transparent_1px)] bg-size-[48px_48px]',
  },
  dots: {
    neutral: 'bg-[image:radial-gradient(var(--color-border-strong)_1px,transparent_1px)] bg-size-[20px_20px]',
    primary: 'bg-[image:radial-gradient(color-mix(in_oklab,var(--color-primary)_45%,transparent)_1px,transparent_1px)] bg-size-[20px_20px]',
  },
}
const BEAM_COLORS: Record<string, string> = { neutral: 'via-ink-faint', primary: 'via-primary' }
const BLOB_COLORS: Record<string, string[]> = {
  neutral: ['bg-ink/10', 'bg-ink-muted/10', 'bg-ink-faint/15'],
  primary: ['bg-primary/30', 'bg-info/25', 'bg-primary/20'],
}
// Where each blob sits, how far it drifts, and its own start offset so the three never move together.
const BLOB_SPOTS = [
  { place: '-top-24 left-[5%] size-72 sm:size-96 [--aurora-x:10%] [--aurora-y:8%]', delay: '0s' },
  { place: 'top-1/4 right-[5%] size-64 sm:size-80 [--aurora-x:-12%] [--aurora-y:6%]', delay: '-6s' },
  { place: '-bottom-24 left-1/3 size-72 sm:size-96 [--aurora-x:8%] [--aurora-y:-10%]', delay: '-12s' },
]

const kind = computed(() => (props.variant === 'dots' || props.variant === 'aurora' ? props.variant : 'grid'))
const tone = computed(() => (props.color === 'primary' ? 'primary' : 'neutral'))
const layerClass = computed(() => FADES[props.fade] ?? FADES.radial)
const patternClass = computed(() => PATTERNS[kind.value]?.[tone.value])
const beamColor = computed(() => BEAM_COLORS[tone.value])
const blobs = computed(() => BLOB_SPOTS.map((spot, i) => ({ ...spot, color: BLOB_COLORS[tone.value]![i]! })))
</script>

<template>
  <div class="i-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden" :data-variant="kind" aria-hidden="true">
    <div data-part="layer" class="absolute inset-0" :class="layerClass">
      <template v-if="kind === 'aurora'">
        <div
          v-for="(blob, i) in blobs"
          :key="i"
          data-part="blob"
          class="absolute rounded-full blur-3xl expressive:animate-aurora"
          :class="[blob.place, blob.color]"
          :style="{ animationDelay: blob.delay }"
        />
      </template>
      <template v-else>
        <div data-part="pattern" class="absolute inset-0" :class="patternClass" />
        <template v-if="kind === 'grid'">
          <div data-part="beam" class="absolute top-[192px] left-0 hidden h-px w-1/5 bg-linear-to-r from-transparent to-transparent expressive:block expressive:animate-beam [--beam-x:1]" :class="beamColor" />
          <div data-part="beam" class="absolute top-0 left-[240px] hidden h-1/5 w-px bg-linear-to-b from-transparent to-transparent expressive:block expressive:animate-beam [--beam-y:1]" :class="beamColor" style="animation-delay: -3s" />
        </template>
      </template>
    </div>
  </div>
</template>
