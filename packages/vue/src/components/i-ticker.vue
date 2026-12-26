<!--
  What it does: One line of short news items that scrolls slowly and always has a pause button, or a strip that scrolls by hand when the visitor asks for less motion.
  How to use it: props items, title, autoplay, speed, duration, pauseOnHover; slots none; events none.
  Footprint: fluid, height one text line (below sm a title takes its own line above it); the loop never changes it.
  Needs: none.
  Docs: https://element.ispa.tech/components/ticker
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { marqueeSeconds, prefersReducedMotion, safeHref, watchDocumentHidden } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ITicker' })

type TickerItem = { label: string; href?: string; meta?: string }

const props = defineProps({
  /** The items: a label, an optional link and an optional muted prefix such as a date. */
  items: { type: Array as PropType<TickerItem[]>, default: () => [] },
  /** A chip at the start. It also names the region; without it the string `ispa.ticker.label` does. */
  title: { type: String, default: '' },
  /** Run the loop. On by default: the loop is the point of a ticker. */
  autoplay: { type: Boolean, default: true },
  /** Pixels a second the line moves when no `duration` is set, so a long line moves no faster than a short one. */
  speed: { type: Number, default: 60 },
  /** Seconds one loop takes. 0 (the default) follows `speed`. */
  duration: { type: Number, default: 0 },
  /** Pause while the pointer is over the line. */
  pauseOnHover: { type: Boolean, default: true },
})

const config = useIspaConfig()
const mounted = ref(false)
const reduced = ref(false)
const paused = ref(false)
const hidden = ref(false)
const firstCopy = ref<HTMLElement | null>(null)
const measured = ref(0)
let stopWatching: (() => void) | null = null
let resize: ResizeObserver | null = null

// The server HTML holds the first copy only. The second copy and the loop start once the page is running and there are
// items (they may arrive later), and never under reduced motion.
const looping = computed(() => mounted.value && props.autoplay && !reduced.value && props.items.length > 0)
onMounted(() => {
  reduced.value = prefersReducedMotion()
  mounted.value = true
  stopWatching = watchDocumentHidden((value) => (hidden.value = value))
})
// Without a set duration the loop lasts as long as one copy takes to pass at `speed`, measured again when the copy
// changes size (web fonts, a narrower window, new items).
watch(
  [looping, () => props.duration, () => props.speed],
  () => {
    resize?.disconnect()
    measured.value = 0
    const copy = firstCopy.value
    if (!looping.value || props.duration > 0 || !copy) return
    const pace = () => (measured.value = marqueeSeconds(copy.getBoundingClientRect().width, props.speed > 0 ? props.speed : 60))
    pace()
    if (typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(pace)
      resize.observe(copy)
    }
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  stopWatching?.()
  resize?.disconnect()
})
const seconds = computed(() => (props.duration > 0 ? props.duration : measured.value))

const name = computed(() => props.title || config.t('ispa.ticker.label', 'Latest news'))
const buttonLabel = computed(() => (paused.value ? config.t('ispa.ticker.play', 'Play') : config.t('ispa.ticker.pause', 'Pause')))
// A strip with no loop scrolls by hand, so the keyboard needs to reach it.
const byHand = computed(() => !looping.value)

// The loop's animation rule sits in :where() so it stays one class specific: the pause rules (button, hidden tab,
// hover, focus) then win on specificity, also in sites that build Tailwind with `important`, where `!` decides nothing.
const trackClass = computed(() => [
  'flex w-max items-center motion-safe:[:where(.group[data-loop=true])_&]:animate-marquee motion-reduce:animate-none',
  'group-data-[paused=true]:[animation-play-state:paused]! group-data-[hidden=true]:[animation-play-state:paused]! has-[:focus]:[animation-play-state:paused]!',
  props.pauseOnHover ? 'hover:[animation-play-state:paused]!' : '',
])
const itemClass = 'flex shrink-0 items-center gap-2 whitespace-nowrap after:mx-5 after:size-1 after:shrink-0 after:rounded-full after:bg-ink-faint'
const linkClass = 'rounded-sm text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
</script>

<template>
  <div
    class="i-ticker group grid min-h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:flex"
    role="region"
    :aria-label="name"
    :data-loop="looping ? 'true' : 'false'"
    :data-paused="paused ? 'true' : 'false'"
    :data-hidden="hidden ? 'true' : 'false'"
  >
    <span v-if="title" class="col-span-full shrink-0 justify-self-start rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary-ink" data-part="title">{{ title }}</span>
    <div
      class="min-w-0 flex-1 overflow-x-auto [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      :class="autoplay ? 'motion-safe:group-data-[loop=true]:overflow-hidden' : ''"
      data-part="viewport"
      :tabindex="byHand ? 0 : undefined"
    >
      <div data-part="track" :class="trackClass" :style="seconds > 0 ? { '--marquee-duration': `${seconds}s` } : undefined">
        <ul ref="firstCopy" data-part="copy" class="flex shrink-0 items-center">
          <li v-for="(item, index) in items" :key="index" :class="itemClass">
            <span v-if="item.meta" class="tabular-nums text-ink-muted" data-part="meta">{{ item.meta }}</span>
            <a v-if="safeHref(item.href)" :href="safeHref(item.href)" :class="linkClass">{{ item.label }}</a>
            <span v-else class="text-ink">{{ item.label }}</span>
          </li>
        </ul>
        <!-- Not inert: a headline of the copy is on screen too, so a press on its link has to work. -->
        <ul v-if="looping" data-part="copy" class="flex shrink-0 items-center motion-reduce:hidden" aria-hidden="true">
          <li v-for="(item, index) in items" :key="index" :class="itemClass">
            <span v-if="item.meta" class="tabular-nums text-ink-muted">{{ item.meta }}</span>
            <a v-if="safeHref(item.href)" :href="safeHref(item.href)" :class="linkClass" tabindex="-1">{{ item.label }}</a>
            <span v-else class="text-ink">{{ item.label }}</span>
          </li>
        </ul>
      </div>
    </div>
    <button
      v-if="looping"
      type="button"
      class="flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden"
      data-part="pause-button"
      :aria-label="buttonLabel"
      :title="buttonLabel"
      @click="paused = !paused"
    >
      <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path v-if="paused" d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" />
        <path v-else d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
      </svg>
    </button>
  </div>
</template>
