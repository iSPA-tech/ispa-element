<!--
  What it does: A grid of image thumbnails that open the full image in a dialog with previous and next, a counter, a caption, swipe and zoom.
  How to use it: props items, columns, ratio, modelValue; slots none; events update:modelValue, open, close.
  Footprint: fluid, height rows of the chosen ratio; the dialog never changes the page height.
  Needs: image.
  Docs: https://element.ispa.tech/components/lightbox
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { lightboxRecipe, nextZoom, recipeClasses, safeHref, swipeDirection, wrapIndex } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useModalDialog } from '../composables/modal-dialog'

defineOptions({ name: 'ILightbox' })

type Item = { src: string; thumb?: string; alt: string; caption?: string; width?: number; height?: number }

const props = defineProps({
  /** The pictures: `{ src, thumb?, alt, caption?, width?, height? }`. */
  items: { type: Array as () => Item[], default: () => [] },
  /** Thumbnails per row from the small breakpoint: 2, 3 or 4. */
  columns: { type: Number, default: 3 },
  /** Shape of every thumbnail, such as `4/3`. */
  ratio: { type: String, default: '4/3' },
  /** Index of the open picture, or `null` when closed. Works with `v-model`. */
  modelValue: { type: Number, default: null },
})
const emit = defineEmits<{ (e: 'update:modelValue', index: number | null): void; (e: 'open'): void; (e: 'close'): void }>()

const config = useIspaConfig()
const text = (key: string, fallback: string, vars: Record<string, number> = {}) =>
  Object.entries(vars).reduce((out, [name, value]) => out.replace(`{${name}}`, String(value)), config.t(`ispa.lightbox.${key}`, fallback))

const list = computed(() => (Array.isArray(props.items) ? props.items.filter((item) => item && typeof item.src === 'string') : []))
const valid = (index: number | null) => (index !== null && Number.isInteger(index) && index >= 0 && index < list.value.length ? index : null)
const current = ref<number | null>(valid(props.modelValue))
const built = ref(current.value !== null)
const zoom = ref(1)
const origin = ref('50% 50%')
const item = computed(() => (current.value === null ? null : (list.value[current.value] ?? null)))
const dialogName = computed(() => item.value?.caption || item.value?.alt || '')
const ratio = computed(() => (/^[0-9.]+\s*\/\s*[0-9.]+$/.test(props.ratio) ? props.ratio : '4/3'))
/** Where the open picture stands: a slow or broken file says so. */
const status = ref<'loading' | 'ready' | 'error'>('loading')
const look = computed(() => recipeClasses(lightboxRecipe, { columns: `cols-${props.columns}`, zoom: zoom.value > 1 ? 'zoomed' : 'fit' }))

function show(index: number | null) {
  const next = valid(index)
  if (next !== null) built.value = true
  if (next !== current.value) status.value = 'loading'
  current.value = next
  zoom.value = 1
  origin.value = '50% 50%'
}
// A change that comes from the `modelValue` prop is not reported back; every other change is.
let fromProp = false
watch(
  () => props.modelValue,
  (value) => {
    if (valid(value) === current.value) return
    fromProp = true
    show(value)
    fromProp = false
  },
)
watch(
  current,
  (value) => {
    if (!fromProp) emit('update:modelValue', value)
  },
  { flush: 'sync' },
)
watch(
  () => list.value.length,
  () => {
    if (current.value !== null && valid(current.value) === null) show(null)
  },
)

const { setDialog, onCancel, onMousedown, onClick } = useModalDialog({
  open: () => current.value !== null,
  keyboard: () => true,
  maskClosable: () => true,
  requestClose: () => show(null),
  changed: (open) => {
    if (open) emit('open')
    else emit('close')
  },
})

function openAt(event: MouseEvent, index: number) {
  // The thumbnail is a real link: a click with a modifier key opens it in a new tab or window, or saves it.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  // Some browsers do not focus a link on click; the dialog hands focus back to what had it.
  ;(event.currentTarget as HTMLElement | null)?.focus()
  show(index)
}
function move(by: number) {
  if (current.value === null || list.value.length < 2) return
  show(wrapIndex(current.value + by, list.value.length))
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'ArrowRight') move(1)
  else if (event.key === 'ArrowLeft') move(-1)
  else if (event.key === '+' || event.key === '=') zoom.value = 2
  else if (event.key === '-') zoom.value = 1
  else return
  event.preventDefault()
}

// Swipe on the picture; a press that did not move is a tap, which toggles the zoom.
let start: { x: number; y: number } | null = null
let swiped = false
// The zoom point when a zoomed picture was pressed, in percent: a drag moves the picture from there.
let grab: { x: number; y: number } | null = null
function onDown(event: PointerEvent) {
  start = { x: event.clientX, y: event.clientY }
  swiped = false
  const [x = 50, y = 50] = origin.value.split(' ').map(parseFloat)
  grab = zoom.value > 1 ? { x, y } : null
}
function onUp(event: PointerEvent) {
  if (!start) return
  const [dx, dy] = [event.clientX - start.x, event.clientY - start.y]
  const direction = swipeDirection(dx, dy)
  start = null
  // Zoomed, a drag pans: it neither changes the picture nor counts as a tap.
  if (grab) {
    grab = null
    swiped = Math.hypot(dx, dy) > 8
  } else if (direction !== 0) {
    swiped = true
    move(direction)
  }
}
function onImageClick() {
  if (swiped) {
    swiped = false
    return
  }
  zoom.value = nextZoom(zoom.value)
}
// While zoomed the picture follows the pointer: the point under it stays in view.
function onMove(event: PointerEvent) {
  if (zoom.value === 1) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  if (!rect.width || !rect.height) return
  if (grab && start) {
    // The picture follows the finger, so the zoom point goes the other way.
    const at = (from: number, by: number, size: number) => Math.round(Math.min(100, Math.max(0, from - (by / size) * 100)))
    origin.value = `${at(grab.x, event.clientX - start.x, rect.width)}% ${at(grab.y, event.clientY - start.y, rect.height)}%`
    return
  }
  origin.value = `${Math.round(((event.clientX - rect.left) / rect.width) * 100)}% ${Math.round(((event.clientY - rect.top) / rect.height) * 100)}%`
}

// The link to the full file. A `data:` picture keeps its link, without which the keyboard cannot reach the thumbnail; browsers never
// open such an address as a page.
const fileHref = (src: string) => safeHref(src) ?? (/^\s*data:image\//i.test(src) ? src : undefined)
</script>

<template>
  <div class="i-lightbox" :class="look.root">
    <div data-part="grid" :class="look.parts.grid">
      <a
        v-for="(entry, index) in list"
        :key="index"
        :href="fileHref(entry.src)"
        data-part="thumbnail"
        :class="look.parts.thumbnail"
        :style="{ aspectRatio: ratio }"
        @click="openAt($event, index)"
      >
        <img :src="entry.thumb || entry.src" :alt="entry.alt" :width="entry.width" :height="entry.height" loading="lazy" decoding="async" :class="look.parts.thumb" />
      </a>
    </div>
    <dialog
      v-if="built"
      :ref="setDialog"
      :class="look.parts.dialog"
      :aria-label="dialogName || undefined"
      @cancel="onCancel"
      @mousedown="onMousedown"
      @click="onClick"
      @keydown="onKey"
    >
      <div data-mask :class="look.parts.mask">
        <button type="button" data-part="close" :class="look.parts.close" :aria-label="text('close', 'Close')" @click="show(null)">
          <svg :class="look.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg>
        </button>
        <button type="button" data-part="zoom" :class="look.parts.zoom" :aria-label="text('zoom', 'Zoom')" :aria-pressed="zoom > 1 ? 'true' : 'false'" @click="zoom = nextZoom(zoom)">
          <svg :class="look.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9zm6.25-2.5a.75.75 0 011.5 0v1.75h1.75a.75.75 0 010 1.5H9.75v1.75a.75.75 0 01-1.5 0V9.75H6.5a.75.75 0 010-1.5h1.75V6.5z" clip-rule="evenodd" /></svg>
        </button>
        <template v-if="list.length > 1">
          <button type="button" data-part="previous" :class="look.parts.previous" :aria-label="text('prev', 'Previous image')" @click="move(-1)">
            <svg :class="look.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clip-rule="evenodd" /></svg>
          </button>
          <button type="button" data-part="next" :class="look.parts.next" :aria-label="text('next', 'Next image')" @click="move(1)">
            <svg :class="look.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd" /></svg>
          </button>
        </template>
        <div v-if="item" data-part="stage" :class="look.parts.stage" @pointerdown="onDown" @pointerup="onUp" @pointercancel="start = grab = null" @pointermove="onMove">
          <span v-if="status === 'loading'" :class="look.parts.spinner" aria-hidden="true" data-part="spinner" />
          <p v-if="status === 'error'" :class="look.parts.error" role="alert" data-part="error">{{ text('error', 'The picture could not be loaded') }}</p>
          <img
            v-show="status !== 'error'"
            :key="current ?? 0"
            :src="item.src"
            :alt="item.alt"
            data-part="image"
            :class="look.parts.image"
            :style="{ scale: String(zoom), transformOrigin: origin }"
            draggable="false"
            @click="onImageClick"
            @load="status = 'ready'"
            @error="status = 'error'"
          />
        </div>
        <!-- A picture change is said: the counter and the caption are one polite region. -->
        <div aria-live="polite" aria-atomic="true" :class="look.parts.info" data-part="info">
          <p v-if="item?.caption" data-part="caption" :class="look.parts.caption">{{ item.caption }}</p>
          <p v-if="current !== null" data-part="counter" :class="look.parts.counter">{{ text('counter', '{n} of {total}', { n: current + 1, total: list.length }) }}</p>
        </div>
      </div>
    </dialog>
  </div>
</template>
