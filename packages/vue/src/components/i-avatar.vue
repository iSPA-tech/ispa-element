<!--
  What it does: Round or square picture of a person or an account, with a text or icon in its place when there is no picture.
  How to use it: props src, alt, size, shape; slots default; events error.
  Footprint: fixed, height 32px default, 24px small, 40px large, or the number of pixels.
  Needs: none.
  Docs: https://element.ispa.tech/components/avatar
-->
<script setup lang="ts">
import { avatarRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, onMounted, ref, watch, type PropType } from 'vue'

defineOptions({ name: 'IAvatar' })

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  /** `small`, `default`, `large` or a number of pixels. */
  size: { type: [String, Number] as PropType<string | number>, default: 'default' },
  shape: { type: String, default: 'circle' },
})
const emit = defineEmits(['error'])

// A picture that fails to load gives way to the slot; a new `src` tries again.
const failed = ref(false)
watch(() => props.src, () => (failed.value = false))
const showImage = computed(() => props.src !== '' && !failed.value)
function onError(event: Event) {
  failed.value = true
  emit('error', event)
}
// A picture that failed before the page was hydrated has fired its `error` already; fire it again for the listener.
const image = ref<HTMLImageElement | null>(null)
onMounted(() => {
  if (image.value?.complete && !image.value.naturalWidth) image.value.dispatchEvent(new Event('error'))
})

// `size="72"` in markup is a string.
const pixels = computed(() => (props.size !== '' && Number.isFinite(Number(props.size)) ? Math.trunc(Number(props.size)) : null))
// A number of pixels is data, so it goes in as a custom property that the utilities read.
const sizeStyle = computed(() => (pixels.value !== null ? { '--avatar-size': `${pixels.value}px`, '--avatar-font': `${Math.round(pixels.value / 2)}px` } : undefined))
const classes = computed(() =>
  recipeClasses(avatarRecipe, {
    // `pixels` is not a name a page can ask for: without a number it would read properties that are not set.
    size: pixels.value !== null ? 'pixels' : props.size === 'pixels' ? undefined : String(props.size),
    shape: props.shape,
  }),
)
</script>

<template>
  <span
    class="i-avatar"
    :class="classes.root"
    :style="sizeStyle"
    :data-shape="shape === 'square' ? 'square' : 'circle'"
  >
    <img v-if="showImage" ref="image" :class="classes.parts.image" :src="src" :alt="alt" data-part="image" @error="onError" />
    <span v-else :class="classes.parts.fallback" :role="alt ? 'img' : undefined" :aria-label="alt || undefined" data-part="fallback">
      <slot>
        <svg :class="classes.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 7c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H3V17z" /></svg>
      </slot>
    </span>
  </span>
</template>
