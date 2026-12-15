<!--
  What it does: A headline or sentence whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword, while the full text stays in the page for readers, search engines and visitors without JavaScript.
  How to use it: props text, effect, as, words, autoplay, interval; slots none; events none.
  Footprint: fluid, height the height of the text; the effect never changes it.
  Needs: none.
  Docs: https://element.ispa.io/components/text-effect
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createRotator, type Rotator } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useReveal } from '../composables/reveal'

defineOptions({ name: 'ITextEffect' })

const props = defineProps({
  /** The text. For `rotate`, the sentence with `{word}` where the keyword goes. */
  text: { type: String, default: '' },
  /** `mask`, `words`, `highlight` or `rotate`. */
  effect: { type: String, default: 'words' },
  /** Tag of the root. */
  as: { type: String, default: 'span' },
  /** The keywords of `rotate`. */
  words: { type: Array as () => string[], default: () => [] },
  /** Rotate the keyword on its own; shows a pause button. */
  autoplay: { type: Boolean, default: false },
  /** Milliseconds a keyword stays. */
  interval: { type: Number, default: 2400 },
})

const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)
useReveal(root)

// Stagger: 60ms a word, capped at the twelfth so a long sentence does not take seconds.
const delay = (i: number) => ({ '--d': `${Math.min(i, 11) * 60}ms` })
const tokens = computed(() => props.text.split(/\s+/).filter(Boolean))
const lines = computed(() => props.text.split('\n'))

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
  <component :is="as" ref="root" class="i-text-effect group" :data-effect="effect">
    <template v-if="effect === 'rotate'">{{ parts.before }}<span
        :key="index"
        class="relative expressive:inline-block expressive:animate-count"
        data-part="rotating-word"
        :aria-hidden="autoplay ? 'true' : undefined"
      >{{ current }}</span><span v-if="autoplay" class="sr-only" data-part="list">{{ words.join(', ') }}</span>{{ parts.after }}<button
        v-if="autoplay"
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
    <template v-else-if="effect === 'mask'">
      <span v-for="(line, i) in lines" :key="i" class="block expressive:overflow-hidden" data-part="line"><span class="block expressive:transition-[translate] expressive:duration-slower expressive:ease-smooth expressive:group-data-[reveal=pending]:translate-y-full">{{ line }}</span></span>
    </template>
    <mark
      v-else-if="effect === 'highlight'"
      class="relative isolate bg-transparent text-inherit [box-decoration-break:clone] before:absolute before:inset-0 before:-z-10 before:origin-left before:rounded-sm before:bg-primary-soft expressive:before:transition-[scale] expressive:before:duration-slower expressive:before:ease-smooth expressive:group-data-[reveal=pending]:before:scale-x-0"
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
