<!--
  What it does: A row of customer or partner logos, a wrapped static grid by default and an endless slow loop when autoplay is on, always with a pause control.
  How to use it: props autoplay, duration, direction, pauseOnHover, label, pauseLabel, playLabel; slots default; events none.
  Footprint: fluid, height the tallest logo; the loop never changes it.
  Needs: none.
  Docs: https://element.ispa.tech/components/logo-marquee
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ILogoMarquee' })

const props = defineProps({
  /** Run the endless loop. Off by default: the logos then show as a wrapped grid. */
  autoplay: { type: Boolean, default: false },
  /** Seconds one full loop takes. */
  duration: { type: Number, default: 40 },
  /** `left` or `right`. */
  direction: { type: String, default: 'left' },
  /** Pause while the pointer is over the track. */
  pauseOnHover: { type: Boolean, default: true },
  /** Accessible name of the region. */
  label: { type: String, default: '' },
  /** Name of the pause button. Falls back to the string `ispa.logo-marquee.pause`. */
  pauseLabel: { type: String, default: '' },
  /** Name of the button while paused. Falls back to the string `ispa.logo-marquee.play`. */
  playLabel: { type: String, default: '' },
})

const config = useIspaConfig()
const paused = ref(false)
const buttonLabel = computed(() =>
  paused.value
    ? props.playLabel || config.t('ispa.logo-marquee.play', 'Play')
    : props.pauseLabel || config.t('ispa.logo-marquee.pause', 'Pause'),
)

// A row of few logos is narrower than a wide page, so each copy repeats them until it is at least as wide as the track.
const viewport = useTemplateRef<HTMLElement>('viewport')
const set = useTemplateRef<HTMLElement[]>('set')
const repeats = ref(1)
let resize: ResizeObserver | null = null
function fill() {
  const one = set.value?.[0]?.getBoundingClientRect().width ?? 0
  const room = viewport.value?.getBoundingClientRect().width ?? 0
  // 48px is the gap after each set (gap-x-12). Capped, so a logo of almost no width cannot fill the page with nodes.
  repeats.value = one > 0 ? Math.min(20, Math.max(1, Math.ceil(room / (one + 48)))) : 1
}
function watchSize() {
  resize?.disconnect()
  if (!viewport.value) return
  fill()
  if (typeof ResizeObserver === 'undefined') return
  resize = new ResizeObserver(fill)
  resize.observe(viewport.value)
  // Pictures that arrive change the width of a set.
  if (set.value?.[0]) resize.observe(set.value[0])
}
onMounted(watchSize)
watch(() => props.autoplay, watchSize, { flush: 'post' })
onBeforeUnmount(() => resize?.disconnect())

// The track holds two equal copies, so moving it by half its width loops without a jump.
const trackClass = computed(() => [
  'flex w-max items-center motion-safe:animate-marquee motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center',
  'group-data-[paused=true]:[animation-play-state:paused] has-[:focus-visible]:[animation-play-state:paused]',
  props.pauseOnHover ? 'hover:[animation-play-state:paused]' : '',
  props.direction === 'right' ? '[animation-direction:reverse]' : '',
])
const copyClass = 'flex shrink-0 items-center gap-x-12 pr-12 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6 motion-reduce:pr-0'
const setClass = 'flex shrink-0 items-center gap-x-12 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6'
</script>

<template>
  <div
    class="i-logo-marquee group relative"
    :role="label ? 'region' : undefined"
    :aria-label="label || undefined"
    :data-paused="paused ? 'true' : 'false'"
  >
    <div v-if="!autoplay" data-part="track" class="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
      <slot />
    </div>
    <template v-else>
      <div ref="viewport" class="overflow-hidden">
        <div data-part="track" :class="trackClass" :style="{ '--marquee-duration': `${duration * repeats}s` }">
          <div data-part="copy" :class="copyClass">
            <div
              v-for="n in repeats"
              :key="n"
              ref="set"
              :class="[setClass, n > 1 ? 'motion-reduce:hidden' : '']"
              :aria-hidden="n > 1 ? 'true' : undefined"
              :inert="n > 1 ? true : undefined"
              data-part="set"
            ><slot /></div>
          </div>
          <div data-part="copy" :class="[copyClass, 'motion-reduce:hidden']" aria-hidden="true" inert>
            <div v-for="n in repeats" :key="n" :class="setClass"><slot /></div>
          </div>
        </div>
      </div>
      <button
        type="button"
        class="mx-auto mt-4 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden"
        :aria-label="buttonLabel"
        @click="paused = !paused"
      >
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path v-if="paused" d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" />
          <path v-else d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
        </svg>
        <span>{{ buttonLabel }}</span>
      </button>
    </template>
  </div>
</template>
