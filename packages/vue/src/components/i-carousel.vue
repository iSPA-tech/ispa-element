<!--
  What it does: A horizontal strip of slides that snap into place, with arrows, dots and an optional autoplay that can always be paused.
  How to use it: props label, modelValue, perView, loop, autoplay, interval, arrows, dots, aspect; slots default; events update:modelValue, change.
  Footprint: fluid, height the tallest slide, or the height set by aspect; slides never change it.
  Needs: carousel-item.
  Docs: https://element.ispa.tech/components/carousel
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onUpdated, ref, useTemplateRef, watch } from 'vue'
import { createCarousel, type Carousel } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ICarousel' })

const props = defineProps({
  /** Accessible name of the carousel. */
  label: { type: String, default: '' },
  /** The active slide, 0-based. Works with `v-model`. */
  modelValue: { type: Number, default: 0 },
  /** Slides in view: 1, 2 or 3. */
  perView: { type: Number, default: 1 },
  /** Wrap the arrows and Home/End at the ends. */
  loop: { type: Boolean, default: false },
  /** Advance by itself. Off by default; a pause button is then always shown. */
  autoplay: { type: Boolean, default: false },
  /** Milliseconds between automatic moves. */
  interval: { type: Number, default: 5000 },
  arrows: { type: Boolean, default: true },
  dots: { type: Boolean, default: true },
  /** A ratio such as `16/9` given to every slide. */
  aspect: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', index: number): void; (e: 'change', index: number): void }>()

const config = useIspaConfig()
const viewport = useTemplateRef<HTMLElement>('viewport')
const active = ref(props.modelValue)
const total = ref(0)
const playing = ref(false)
const positions = ref(0)
const status = ref('')
// Arrows lie over the slides only when every slide is a picture with no text; over text they would hide it.
const overlay = ref(false)
// The visitor's pause outlives a rebuild (a slide added, a prop changed).
let userPaused = false
const endReached = ref(false)
let carousel: Carousel | null = null

const text = (key: string, fallback: string, vars: Record<string, number> = {}) =>
  Object.entries(vars).reduce((out, [name, value]) => out.replace(`{${name}}`, String(value)), config.t(`ispa.carousel.${key}`, fallback))

const widths = computed(() => {
  const base = '[&>*]:basis-full'
  if (props.perView === 2) return `${base} sm:[&>*]:basis-1/2`
  if (props.perView === 3) return `${base} sm:[&>*]:basis-1/2 lg:[&>*]:basis-1/3`
  return base
})
const hasControls = computed(() => total.value > 1)
const atStart = computed(() => !props.loop && active.value <= 0)
const atEnd = computed(() => !props.loop && (active.value >= total.value - 1 || endReached.value))

function syncSlides() {
  const el = viewport.value
  if (!el) return
  const list = [...el.children] as HTMLElement[]
  list.forEach((slide, i) => slide.setAttribute('aria-label', text('slide', 'Slide {n} of {total}', { n: i + 1, total: list.length })))
  overlay.value = list.length > 0 && list.every((slide) => !slide.textContent?.trim() && !!slide.querySelector('img, picture, video'))
  if (list.length !== total.value) {
    total.value = list.length
    build()
  }
}
function build() {
  carousel?.destroy()
  carousel = null
  const el = viewport.value
  if (!el || !el.children.length) return
  carousel = createCarousel(el, {
    loop: props.loop,
    autoplay: props.autoplay && !userPaused,
    interval: props.interval,
    start: active.value,
    onLayout: measure,
    onChange(index) {
      active.value = index
      endReached.value = carousel?.atEnd ?? false
      // Said only while nothing moves by itself.
      status.value = playing.value ? '' : text('slide', 'Slide {n} of {total}', { n: index + 1, total: total.value })
      emit('update:modelValue', index)
      emit('change', index)
    },
  })
  playing.value = carousel.playing
  active.value = carousel.index
  measure()
}
function measure() {
  positions.value = carousel?.positions ?? 0
  endReached.value = carousel?.atEnd ?? false
}
watch(() => [props.loop, props.autoplay, props.interval], build)
onMounted(syncSlides)
onUpdated(syncSlides)
onBeforeUnmount(() => carousel?.destroy())
watch(
  () => props.modelValue,
  (value) => {
    if (value === active.value) return
    if (!carousel) {
      active.value = value
      return
    }
    const before = carousel.index
    carousel.goTo(value)
    active.value = carousel.index
    // A position the strip cannot reach and that moved nothing: the model is told where the strip is.
    if (carousel.index === before && value !== before) emit('update:modelValue', before)
  },
)

function onKey(event: KeyboardEvent) {
  // Keys typed in a field, a select or a slider inside a slide are theirs.
  if (!carousel || event.target !== event.currentTarget) return
  const last = total.value - 1
  if (event.key === 'ArrowRight') carousel.next()
  else if (event.key === 'ArrowLeft') carousel.prev()
  else if (event.key === 'Home') carousel.goTo(0)
  else if (event.key === 'End') carousel.goTo(last)
  else return
  event.preventDefault()
}
function togglePlay() {
  if (!carousel) return
  userPaused = playing.value
  if (playing.value) carousel.pause()
  else carousel.play()
  playing.value = carousel.playing
}
// The button reads "paused" when the user stopped it; under reduced motion nothing runs and the button is hidden.
const paused = computed(() => !playing.value)

const arrow =
  'grid size-9 shrink-0 place-items-center rounded-full bg-surface/90 text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-40'
const PREV = 'M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z'
const NEXT = 'M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z'
// Over a picture the arrow shares the grid cell of the strip, so it centres on the slide and not on the dots too.
const over = 'relative self-center [grid-area:1/1] mx-2'
</script>

<template>
  <div class="i-carousel relative grid grid-cols-[minmax(0,1fr)]" role="region" aria-roledescription="carousel" :aria-label="label || undefined">
    <div
      ref="viewport"
      data-part="viewport"
      tabindex="0"
      class="relative flex snap-x snap-mandatory overflow-x-auto [grid-area:1/1] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-scrollbar]:hidden"
      :class="widths"
      :style="aspect ? { '--carousel-aspect': aspect } : undefined"
      @keydown="onKey"
    >
      <slot />
    </div>
    <span class="sr-only" :aria-live="autoplay && playing ? 'off' : 'polite'" aria-atomic="true" data-part="status">{{ status }}</span>
    <template v-if="hasControls">
      <template v-if="arrows && overlay">
        <button type="button" data-part="previous" :class="[arrow, over, 'justify-self-start']" :aria-label="text('prev', 'Previous slide')" :disabled="atStart" @click="carousel?.prev()">
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" :d="PREV" clip-rule="evenodd" /></svg>
        </button>
        <button type="button" data-part="next" :class="[arrow, over, 'justify-self-end']" :aria-label="text('next', 'Next slide')" :disabled="atEnd" @click="carousel?.next()">
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" :d="NEXT" clip-rule="evenodd" /></svg>
        </button>
      </template>
      <div v-if="dots || autoplay || (arrows && !overlay)" class="mt-3 flex flex-wrap items-center justify-center gap-3" data-part="controls">
        <button v-if="arrows && !overlay" type="button" data-part="previous" :class="arrow" :aria-label="text('prev', 'Previous slide')" :disabled="atStart" @click="carousel?.prev()">
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" :d="PREV" clip-rule="evenodd" /></svg>
        </button>
        <div v-if="dots" class="flex flex-wrap items-center justify-center">
          <button
            v-for="n in positions"
            :key="n"
            type="button"
            data-part="dot"
            class="group grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
            :aria-label="text('go', 'Go to slide {n}', { n })"
            :aria-current="n - 1 === active ? 'true' : undefined"
            @click="carousel?.goTo(n - 1)"
          >
            <!-- The active dot is a pill as well as coloured, so it does not rest on colour alone. -->
            <span
              class="h-2.5 rounded-full expressive:transition-[width] expressive:duration-fast expressive:ease-spring"
              :class="n - 1 === active ? 'w-5 bg-primary-mark' : 'w-2.5 bg-border-strong group-hover:bg-ink-muted'"
              aria-hidden="true"
            />
          </button>
        </div>
        <button v-if="arrows && !overlay" type="button" data-part="next" :class="arrow" :aria-label="text('next', 'Next slide')" :disabled="atEnd" @click="carousel?.next()">
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" :d="NEXT" clip-rule="evenodd" /></svg>
        </button>
        <button
          v-if="autoplay"
          type="button"
          data-part="pause"
          class="grid size-7 place-items-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden"
          :aria-label="paused ? text('play', 'Start autoplay') : text('pause', 'Pause autoplay')"
          @click="togglePlay"
        >
          <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path v-if="paused" d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" />
            <path v-else d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
          </svg>
        </button>
      </div>
    </template>
  </div>
</template>
