<!--
  What it does: A picture that reserves its space before it loads, so the page never jumps, with a placeholder, an error fallback and the right loading priority.
  How to use it: props src, alt, width, height, ratio, srcset, sizes, priority, placeholder, blur, fit, fallback; slots fallback; events load, error.
  Footprint: fluid, height set by width and height, or by ratio; the box exists before the file arrives.
  Needs: none.
  Docs: https://element.ispa.tech/components/image
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { watchImage } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IImage' })

const props = defineProps({
  /** The file. */
  src: { type: String, default: '' },
  /** What the picture shows; `''` for a purely decorative picture. */
  alt: { type: String, default: '' },
  /** Pixel width of the file; with `height` it reserves the space. */
  width: { type: Number, default: undefined },
  /** Pixel height of the file. */
  height: { type: Number, default: undefined },
  /** Aspect ratio such as `16/9`; wins over `width` and `height` for the box. */
  ratio: { type: String, default: '' },
  srcset: { type: String, default: '' },
  sizes: { type: String, default: '' },
  /** The largest thing on first paint: loads eager with high fetch priority, no placeholder. */
  priority: { type: Boolean, default: false },
  /** `none`, `skeleton` or `blur`. */
  placeholder: { type: String, default: 'skeleton' },
  /** Tiny data URI shown behind the picture for `placeholder="blur"`. */
  blur: { type: String, default: '' },
  /** `cover` or `contain`. */
  fit: { type: String, default: 'cover' },
  /** Text shown when the file fails. Falls back to the string `ispa.image.error`. */
  fallback: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'load'): void; (e: 'error'): void }>()

const config = useIspaConfig()
const img = ref<HTMLImageElement | null>(null)
const state = ref<'loading' | 'loaded' | 'error'>('loading')
let stop: (() => void) | null = null

// Only a ratio and only a tiny image in a data URI reach the style, also in a server render.
const RATIO = /^\s*\d+(\.\d+)?(\s*\/\s*\d+(\.\d+)?)?\s*$/
const blurred = computed(() => (props.placeholder === 'blur' && /^data:image\/[^'"\\\n]*$/.test(props.blur) ? props.blur : ''))
const box = computed(() => {
  if (RATIO.test(props.ratio)) return props.ratio
  return props.width && props.height ? `${props.width} / ${props.height}` : ''
})
const placeholderStyle = computed(() => (blurred.value ? { backgroundImage: `url("${blurred.value}")` } : undefined))
const showPlaceholder = computed(() => !props.priority && props.placeholder !== 'none')

if (process.env.NODE_ENV !== 'production' && !box.value) {
  console.warn('[ispa-element] i-image needs width and height, or ratio: without them the page jumps when the picture arrives.')
}

// A new file gets a new try.
watch(
  () => [props.src, props.srcset],
  () => (state.value = 'loading'),
)
onMounted(() => {
  if (!img.value) return
  stop = watchImage(img.value, (next) => {
    state.value = next
    if (next === 'loaded') emit('load')
    else emit('error')
  })
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div class="i-image group relative block w-full overflow-hidden" :style="box ? { aspectRatio: box } : undefined" :data-state="state">
    <div
      v-if="showPlaceholder"
      class="absolute inset-0 group-data-[state=loaded]:opacity-0 expressive:transition-opacity expressive:duration-base expressive:ease-standard"
      :class="blurred ? 'scale-110 bg-cover bg-center blur-lg' : 'bg-border bg-linear-to-r from-transparent via-surface-sunken to-transparent bg-size-[200%_100%] bg-no-repeat animate-shimmer motion-reduce:animate-none motion-reduce:bg-none'"
      :style="placeholderStyle"
      data-part="placeholder"
      aria-hidden="true"
    />
    <img
      ref="img"
      class="relative block size-full"
      :class="[fit === 'contain' ? 'object-contain' : 'object-cover', state === 'error' ? 'invisible' : '']"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :srcset="srcset || undefined"
      :sizes="sizes || undefined"
      :loading="priority ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : undefined"
      decoding="async"
    />
    <div v-if="state === 'error'" class="absolute inset-0 grid place-items-center bg-surface-sunken p-4 text-center text-sm text-ink-muted" data-part="fallback" :role="alt ? 'img' : undefined" :aria-label="alt || undefined" :aria-hidden="alt ? undefined : 'true'">
      <slot name="fallback">{{ fallback || (alt ? config.t('ispa.image.error', 'Image unavailable') : '') }}</slot>
    </div>
  </div>
</template>
