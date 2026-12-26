<!--
  What it does: A video, a map or any page in a frame that keeps its box, with a poster and one button first for a video or a map, so nothing of a third party loads before the visitor asks (unless the page sets a remote poster or youtubePoster).
  How to use it: props src, title, ratio, height, facade, poster, youtubePoster; slots none; events none.
  Footprint: fluid, height set by ratio, or by height with ratio auto; the frame replaces the facade in the same box, so nothing shifts.
  Needs: none.
  Docs: https://element.ispa.tech/components/embed
-->
<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { embedFrameSrc, mapSearchLink, parseEmbed, youtubePoster as youtubeImage } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IEmbed' })

const props = defineProps({
  /** The address: a YouTube or Vimeo page, a Google Maps embed address or any `https:` page. */
  src: { type: String, required: true },
  /** The name of the frame. Without it the string for a video, a map or other content is used, and development logs a warning. */
  title: { type: String, default: '' },
  /** `16/9`, `4/3`, `1/1` or `auto` (the height in pixels is then `height`). */
  ratio: { type: String, default: '16/9' },
  /** Pixels, with `ratio="auto"`. */
  height: { type: Number, default: 360 },
  /** Show a poster and one button first. On for a video and a map, off for any other page. */
  facade: { type: Boolean, default: undefined },
  /** The image of the facade. Without one the facade is a neutral panel. */
  poster: { type: String, default: '' },
  /** Show the YouTube video's own picture when there is no `poster`. It is fetched from i.ytimg.com as soon as the facade is in view. */
  youtubePoster: { type: Boolean, default: false },
})

const config = useIspaConfig()
const frame = useTemplateRef<HTMLIFrameElement>('frame')
const loaded = ref(false)
// Without a script the facade is a plain link; once the page runs it is a button.
const ready = ref(false)
onMounted(() => (ready.value = true))
// A new address is a new third party: the visitor asks again.
watch(
  () => props.src,
  () => (loaded.value = false),
)

const parsed = computed(() => parseEmbed(props.src))
const kind = computed(() => parsed.value.provider)
// Vimeo is a video too: the parser gives it an id.
const video = computed(() => kind.value === 'youtube' || !!parsed.value.id)
const withFacade = computed(() => props.facade ?? (kind.value === 'map' || video.value))
const showFrame = computed(() => !withFacade.value || loaded.value)

const name = computed(
  () => props.title || (video.value ? config.t('ispa.embed.video', 'Video') : kind.value === 'map' ? config.t('ispa.embed.map', 'Map') : config.t('ispa.embed.content', 'Embedded content')),
)
if (process.env.NODE_ENV !== 'production' && !props.title) {
  console.warn('[ispa-element] i-embed needs a title: the name of the frame for assistive technology. The default name is used.')
}
const buttonLabel = computed(() => {
  const [key, fallback] = kind.value === 'map' ? ['show-map', 'Show map: {title}'] : video.value ? ['play', 'Play video: {title}'] : ['show', 'Show content: {title}']
  return config.t(`ispa.embed.${key}`, fallback).replace('{title}', name.value)
})
const frameSrc = computed(() => embedFrameSrc(parsed.value, withFacade.value))
const posterSrc = computed(() => props.poster || (props.youtubePoster && kind.value === 'youtube' && parsed.value.id ? youtubeImage(parsed.value.id) : ''))
// The address the facade link opens without a script: the page of a map search when there is one, else the address given.
const original = computed(() => (kind.value === 'map' ? mapSearchLink(parsed.value.src) || props.src : props.src.trim()))
const mapLink = computed(() => (kind.value === 'map' ? mapSearchLink(parsed.value.src) : ''))

const BOX = { '16/9': 'aspect-video', '4/3': 'aspect-4/3', '1/1': 'aspect-square' } as Record<string, string>
const boxClass = computed(() => (props.ratio === 'auto' ? 'h-(--embed-height)' : (BOX[props.ratio] ?? 'aspect-video')))
const boxStyle = computed(() => (props.ratio === 'auto' ? { '--embed-height': `${props.height}px` } : undefined))
const allow = computed(() => (video.value ? 'autoplay; encrypted-media; picture-in-picture; fullscreen' : undefined))

async function play(event: Event) {
  event.preventDefault()
  loaded.value = true
  await nextTick()
  frame.value?.focus()
}
function onKeydown(event: KeyboardEvent) {
  // A link answers Enter only; as a button it answers Space as well.
  if (event.key === ' ') void play(event)
}
</script>

<template>
  <div v-if="parsed.src" class="i-embed">
    <div class="relative w-full overflow-hidden rounded-lg bg-surface-sunken inset-ring inset-ring-border" :class="boxClass" :style="boxStyle" data-part="box" :data-state="showFrame ? 'loaded' : 'facade'">
      <iframe
        v-if="showFrame"
        ref="frame"
        class="absolute inset-0 size-full border-0"
        :src="frameSrc"
        :title="name"
        :allow="allow"
        :loading="withFacade ? undefined : 'lazy'"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
        data-part="frame"
      ></iframe>
      <a
        v-else
        :href="original"
        :role="ready ? 'button' : undefined"
        class="group absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        data-part="facade"
        @click="play"
        @keydown="onKeydown"
      >
        <img v-if="posterSrc" class="absolute inset-0 size-full object-cover" :src="posterSrc" alt="" loading="lazy" data-part="poster" />
        <span class="relative flex size-14 items-center justify-center rounded-full bg-ink/70 text-surface transition-transform duration-fast ease-standard motion-reduce:transition-none expressive:group-hover:scale-110" data-part="play-icon" aria-hidden="true">
          <svg v-if="kind === 'map'" class="size-7" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clip-rule="evenodd" /></svg>
          <svg v-else-if="video" class="size-7" viewBox="0 0 20 20" fill="currentColor"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /></svg>
          <!-- A page is opened, not played. -->
          <svg v-else class="size-7" viewBox="0 0 20 20" fill="currentColor" data-part="open-icon"><path d="M4.25 5.5a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-4a.75.75 0 011.5 0v4A2.25 2.25 0 0112.75 17h-8.5A2.25 2.25 0 012 14.75v-8.5A2.25 2.25 0 014.25 4h5a.75.75 0 010 1.5h-5z" /><path d="M6.194 12.753a.75.75 0 001.06.053L16.5 4.44v2.81a.75.75 0 001.5 0v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 000 1.5h2.553l-9.056 8.194a.75.75 0 00-.053 1.06z" /></svg>
        </span>
        <span class="relative max-w-full rounded-md bg-surface/90 px-2.5 py-1 text-center text-sm font-medium text-ink" data-part="label">{{ buttonLabel }}</span>
      </a>
    </div>
    <a v-if="mapLink" :href="mapLink" class="mt-2 inline-block rounded-sm text-sm text-primary-ink underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" target="_blank" rel="noopener noreferrer" data-part="map-link">{{ config.t('ispa.embed.open-map', 'Open in Google Maps') }}</a>
  </div>
</template>
