<!--
  What it does: A headline or sentence whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword, while the full text stays in the page for readers, search engines and visitors without JavaScript.
  How to use it: props text, effect, as, words, autoplay, interval, mark, color, size, speed; slots none; events none.
  Footprint: fluid, height the height of the text; the effect never changes it.
  Needs: none.
  Docs: https://element.ispa.tech/components/text-effect
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { ANNOTATE_PATHS, CIRCLE_PATH, annotateMark, circleLayout, circleSpeed, createRotator, type Rotator } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useReveal } from '../composables/reveal'

defineOptions({ name: 'ITextEffect' })

const props = defineProps({
  /** The text. For `rotate`, the sentence with `{word}` where the keyword goes. */
  text: { type: String, default: '' },
  /** `mask`, `words`, `highlight`, `rotate`, `annotate` or `circle`. */
  effect: { type: String, default: 'words' },
  /** Tag of the root. */
  as: { type: String, default: 'span' },
  /** The keywords of `rotate`. */
  words: { type: Array as () => string[], default: () => [] },
  /** Rotate the keyword on its own; shows a pause button. */
  autoplay: { type: Boolean, default: false },
  /** Milliseconds a keyword stays. */
  interval: { type: Number, default: 2400 },
  /** The shape of `annotate`: `underline`, `circle`, `box` or `highlight`. */
  mark: { type: String, default: 'underline' },
  /** The colour of `annotate`: `primary`, `warning` or `danger`. */
  color: { type: String, default: 'primary' },
  /** `circle`: the width of the ring in px. */
  size: { type: Number, default: 120 },
  /** `circle`: how fast the ring turns under the expressive motion preset: `none`, `slow` or `normal`. */
  speed: { type: String, default: 'slow' },
})

const TAGS = ['span', 'p', 'div', 'strong', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
const tag = computed(() => (TAGS.includes(props.as) ? props.as : 'span'))
// One word has nothing to rotate, so it gets no pause button and is read as it is.
const rotates = computed(() => props.autoplay && props.words.length > 1)
const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)
useReveal(root)

// Stagger: 60ms a word, capped at the twelfth so a long sentence does not take seconds.
const delay = (i: number) => ({ '--d': `${Math.min(i, 11) * 60}ms` })
const tokens = computed(() => props.text.split(/\s+/).filter(Boolean))
const lines = computed(() => props.text.split('\n'))

// `annotate`: a drawn mark behind or around the text. The text itself is never changed.
const MARK_PLACE = {
  underline: 'left-0 top-full -mt-[0.15em] h-[0.5em] w-full',
  circle: 'left-[-0.4em] top-[-0.25em] h-[calc(100%+0.5em)] w-[calc(100%+0.8em)]',
  box: 'left-[-0.2em] top-[-0.1em] h-[calc(100%+0.2em)] w-[calc(100%+0.4em)]',
  highlight: '-z-10 left-0 bottom-0 h-[0.75em] w-full',
} as const
const INK = { primary: 'text-primary-mark', warning: 'text-warning-mark', danger: 'text-danger-mark' } as const
const SOFT = { primary: 'fill-primary-soft', warning: 'fill-warning-soft', danger: 'fill-danger-soft' } as const
// The mark is drawn left to right by opening a clip; a clip changes no layout.
const DRAW = 'expressive:[clip-path:inset(-1em)] expressive:transition-[clip-path] expressive:duration-600 expressive:ease-smooth expressive:group-data-[reveal=pending]:[clip-path:inset(-1em_100%_-1em_-1em)]'
const markName = computed(() => annotateMark(props.mark))
const tone = computed(() => (props.color === 'warning' || props.color === 'danger' ? props.color : 'primary'))

// `circle`: the text on a ring (decorative, aria-hidden) and once in sr-only. The ring turns only under the expressive layer.
const pathId = `ispa-circle-${useId()}`
const circle = computed(() => circleLayout(props.text))
const SPIN = { none: '', slow: 'expressive:animate-spin-slow', normal: 'expressive:animate-spin-slow expressive:[animation-duration:2s]' } as const
const spin = computed(() => SPIN[circleSpeed(props.speed)])

const index = ref(0)
const paused = ref(false)
const parts = computed(() => {
  const at = props.text.indexOf('{word}')
  return at < 0 ? { before: props.text ? `${props.text} ` : '', after: '' } : { before: props.text.slice(0, at), after: props.text.slice(at + 6) }
})
const current = computed(() => props.words[index.value] ?? props.words[0] ?? '')
const pauseLabel = computed(() => config.t('ispa.text-effect.pause', 'Pause the rotating word'))

let rotator: Rotator | null = null
const sync = () => {
  if (!rotator) return
  if (props.autoplay && !paused.value) rotator.start()
  else rotator.stop()
}
onMounted(() => {
  if (props.effect !== 'rotate') return
  rotator = createRotator(props.words, { interval: props.interval, onChange: (i) => (index.value = i) })
  sync()
})
watch([() => props.autoplay, paused], sync)
onBeforeUnmount(() => rotator?.stop())
</script>

<template>
  <component :is="tag" ref="root" class="i-text-effect group" :data-effect="effect">
    <!-- All the words share one grid cell, so the cell is as wide as the longest and nothing after it moves. The hidden
         ones are drawn by CSS from `data-word`, so the sentence holds no repeated text. -->
    <template v-if="effect === 'rotate'">{{ parts.before }}<span :class="rotates ? 'inline-grid' : undefined" data-part="word-box"><template v-if="rotates"><span
          v-for="(word, i) in words"
          :key="i"
          class="invisible [grid-area:1/1] before:content-[attr(data-word)] motion-reduce:hidden"
          :data-word="word"
          aria-hidden="true"
          data-part="sizer"
        /></template><span
        :key="index"
        class="relative [grid-area:1/1] expressive:inline-block expressive:animate-count"
        data-part="rotating-word"
        :aria-hidden="rotates ? 'true' : undefined"
      >{{ current }}</span></span><span v-if="rotates" class="sr-only" data-part="list">{{ words.join(', ') }}</span>{{ parts.after }}<button
        v-if="rotates"
        type="button"
        class="ml-2 inline-grid size-6 place-items-center rounded-full align-middle text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden"
        :aria-pressed="paused"
        :aria-label="pauseLabel"
        data-part="control"
        @click="paused = !paused"
      >
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path v-if="paused" d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" />
          <path v-else d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
        </svg>
      </button>
    </template>
    <template v-else-if="effect === 'circle'">
      <span class="sr-only" data-part="text">{{ text }}</span>
      <svg
        v-if="circle.ring"
        class="inline-block aspect-square h-auto max-w-full align-middle"
        :style="{ width: `${size}px` }"
        viewBox="0 0 100 100"
        aria-hidden="true"
        focusable="false"
        data-part="ring"
      >
        <!-- The group turns around the middle of the box, not the svg itself: the box never grows and the page never gains a scroll bar. -->
        <g class="origin-[50px_50px]" :class="spin">
          <path :id="pathId" :d="CIRCLE_PATH" fill="none" />
          <text :font-size="circle.fontSize" fill="currentColor"><textPath :href="`#${pathId}`" :textLength="circle.circumference" lengthAdjust="spacing">{{ circle.ring }}</textPath></text>
        </g>
      </svg>
    </template>
    <span v-else-if="effect === 'annotate'" class="relative isolate inline" :data-mark="markName">{{ text }}<svg
        class="pointer-events-none absolute overflow-visible"
        :class="[MARK_PLACE[markName], INK[tone], DRAW]"
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        data-part="annotation"
      >
        <path
          :d="ANNOTATE_PATHS[markName]"
          vector-effect="non-scaling-stroke"
          :class="markName === 'highlight' ? ['stroke-none', SOFT[tone]] : 'fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]'"
        />
      </svg></span>
    <template v-else-if="effect === 'mask'">
      <span v-for="(line, i) in lines" :key="i" class="block expressive:overflow-hidden" data-part="line"><span class="block expressive:transition-[translate] expressive:duration-slower expressive:ease-smooth expressive:group-data-[reveal=pending]:translate-y-full">{{ line }}</span></span>
    </template>
    <mark
      v-else-if="effect === 'highlight'"
      class="box-decoration-clone rounded-sm bg-transparent bg-linear-to-r from-primary-soft to-primary-soft bg-size-[100%_100%] bg-no-repeat text-inherit expressive:transition-[background-size] expressive:duration-slower expressive:ease-smooth expressive:group-data-[reveal=pending]:bg-size-[0%_100%]"
    >{{ text }}</mark>
    <template v-else>
      <template v-for="(word, i) in tokens" :key="i">{{ i ? ' ' : '' }}<span
          class="expressive:inline-block expressive:transition-[translate,opacity] expressive:duration-slow expressive:ease-smooth expressive:delay-(--d) expressive:group-data-[reveal=pending]:translate-y-2 expressive:group-data-[reveal=pending]:opacity-0"
          data-part="word"
          :style="delay(i)"
        >{{ word }}</span></template>
    </template>
  </component>
</template>
