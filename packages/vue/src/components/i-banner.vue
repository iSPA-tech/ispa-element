<!--
  What it does: The shared frame for an announcement strip, a cookie or consent notice and a corner pop-up, fixed to the window and remembered once dismissed; it carries no legal text.
  How to use it: props variant, placement, storageKey, dismissible, dismissFor, modelValue, label, messages, interval; slots default, actions; events update:modelValue, dismiss.
  Footprint: fluid, height its content; always fixed to the window, never in the page flow.
  Needs: none.
  Docs: https://element.ispa.tech/components/banner
-->
<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { createRotator, dismissBanner, isDismissed, prefersReducedMotion, releaseFocus, watchEdgeOffset, type Rotator } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IBanner' })

const ROTATE_BUTTON = 'grid size-8 shrink-0 place-items-center rounded-md opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2'

const props = defineProps({
  /** `announcement`, `consent` or `popup`. */
  variant: { type: String, default: 'announcement' },
  /** `top`, `bottom`, `bottom-start` or `bottom-end`; empty takes the place of the variant. */
  placement: { type: String, default: '' },
  /** Remember a dismissal in `localStorage` under this key; empty stores nothing. */
  storageKey: { type: String, default: '' },
  /** Show a close button. A consent notice has none unless this is set: closing it records no choice. */
  dismissible: { type: Boolean, default: true },
  /** Days to stay away after a dismissal; 0 means a year. */
  dismissFor: { type: Number, default: 0 },
  /** Whether it is open. Works with `v-model`. */
  modelValue: { type: Boolean, default: true },
  /** Accessible name. */
  label: { type: String, default: '' },
  /** Plain-text messages that take the place of the default slot. Two or more rotate one at a time. */
  messages: { type: Array as PropType<string[]>, default: () => [] },
  /** Milliseconds each message stays; at least 1000. */
  interval: { type: Number, default: 5000 },
})
const emit = defineEmits<{ (e: 'update:modelValue', open: boolean): void; (e: 'dismiss'): void }>()

const config = useIspaConfig()
// Hidden until mounted: the server markup is the same for every visitor, so a cached page stays cacheable.
const visible = ref(false)
const kind = computed(() => (props.variant === 'consent' || props.variant === 'popup' ? props.variant : 'announcement'))
const instance = getCurrentInstance()
// For a consent notice only a `dismissible` the page wrote counts.
const canDismiss = () => props.dismissible && (kind.value !== 'consent' || 'dismissible' in (instance?.vnode.props ?? {}))
const place = computed(() => {
  if (['top', 'bottom', 'bottom-start', 'bottom-end'].includes(props.placement)) return props.placement
  return kind.value === 'announcement' ? 'top' : kind.value === 'consent' ? 'bottom' : 'bottom-end'
})
const placeClass = computed(
  () =>
    ({
      top: 'inset-x-0 top-0',
      bottom: 'inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)]',
      'bottom-start': 'bottom-4 left-4 max-w-sm',
      'bottom-end': 'right-4 bottom-4 max-w-sm',
    })[place.value],
)
const frame = computed(() =>
  kind.value === 'announcement' ? 'bg-primary text-on-primary' : 'rounded-xl bg-surface text-ink shadow-lg inset-ring inset-ring-border-strong m-4 sm:m-0',
)

// The focus ring of the filled band takes its text colour: the focus colour is nearly the band itself.
const ring = computed(() => (kind.value === 'announcement' ? 'focus-visible:outline-current' : 'focus-visible:outline-focus'))

// Its height, for what sits on the same edge: the sticky header and the reading bar below a top banner, the action bar,
// the offline bar and the float buttons above a bottom one.
const root = ref<HTMLElement | null>(null)
let stopOffset: (() => void) | null = null
function watchOffset() {
  stopOffset?.()
  const top = place.value === 'top'
  stopOffset = root.value ? watchEdgeOffset(root.value, top ? '--ispa-banner-top' : '--ispa-banner-bottom', place.value.startsWith('bottom-') ? 16 : 0) : null
}
watch(place, watchOffset, { flush: 'post' })

// Rotation. Messages are all in the first render and the first one is current; the script only moves `index`.
const index = ref(0)
const live = ref('')
const canPlay = ref(false)
// The person paused it with the button; only the button undoes it.
const manual = ref(false)
let hovering = false
let focused = false
let rotator: Rotator | null = null
const total = computed(() => props.messages.length)
const rotates = computed(() => total.value > 1)
const text = (key: string, fallback: string) => config.t(`ispa.banner.${key}`, fallback)

function halt() {
  rotator?.stop()
  rotator = null
}
function begin() {
  halt()
  if (!rotates.value || !canPlay.value || manual.value || hovering || focused || !visible.value) return
  // The rotator steps from its first entry, so the current message goes first.
  const order = Array.from({ length: total.value }, (_, step) => (index.value + step) % total.value)
  rotator = createRotator(order.map(String), { interval: Math.max(1000, props.interval), onChange: (step) => (index.value = order[step]!) })
  rotator.start()
}
function go(step: number) {
  index.value = (index.value + step + total.value) % total.value
  // A change the person asked for is announced politely; a rotation by itself is not.
  live.value = props.messages[index.value] ?? ''
  begin()
}
function toggle() {
  manual.value = !manual.value
  begin()
}
const onEnter = () => {
  hovering = true
  halt()
}
const onLeave = () => {
  hovering = false
  begin()
}
let returnTo: HTMLElement | null = null
const onFocusIn = (event: FocusEvent) => {
  const from = event.relatedTarget
  if (from instanceof HTMLElement && !root.value?.contains(from)) returnTo = from
  focused = true
  halt()
}
const onFocusOut = (event: FocusEvent) => {
  if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return
  focused = false
  begin()
}
watch(
  () => props.messages,
  () => {
    if (index.value >= total.value) index.value = 0
    begin()
  },
)
watch(() => props.interval, begin)

function refresh() {
  visible.value = props.modelValue && !(props.storageKey && isDismissed(props.storageKey))
  begin()
}
function close() {
  if (!visible.value) return
  if (root.value) releaseFocus(root.value, returnTo)
  visible.value = false
  halt()
  if (props.storageKey) dismissBanner(props.storageKey, props.dismissFor)
  emit('update:modelValue', false)
  emit('dismiss')
}
// Only a key pressed inside the banner: Escape elsewhere is for a dialog, a list or the page, and must not store a dismissal.
function onEscape(event: KeyboardEvent) {
  if (event.defaultPrevented || kind.value === 'consent') return
  event.preventDefault()
  close()
}
onMounted(() => {
  canPlay.value = !prefersReducedMotion()
  refresh()
  watchOffset()
})
onBeforeUnmount(() => {
  halt()
  stopOffset?.()
})
watch(() => props.modelValue, refresh)
</script>

<template>
  <div
    ref="root"
    class="i-banner fixed z-(--z-bar) expressive:animate-pop-in"
    :class="placeClass"
    :hidden="!visible"
    :role="kind === 'announcement' ? 'region' : 'dialog'"
    :aria-modal="kind === 'announcement' ? undefined : 'false'"
    :aria-label="label || undefined"
    :data-variant="kind"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @keydown.esc="onEscape"
  >
    <div class="flex items-start gap-3 p-4 text-sm" :class="[frame, $slots.actions ? 'flex-wrap' : '']">
      <div class="min-w-0" :class="$slots.actions ? ['grow basis-48', canDismiss() ? 'max-sm:basis-[calc(100%-3rem)]' : 'max-sm:basis-full'] : 'flex-1'" data-part="content">
        <template v-if="total">
          <!-- Every message sits in the same cell, so the box is as tall as the longest and nothing moves; only the current one is seen or read. -->
          <div class="grid" data-part="messages">
            <p
              v-for="(message, i) in messages"
              :key="i"
              class="col-start-1 row-start-1 break-words data-[current=false]:invisible data-[current=false]:opacity-0 expressive:transition-[opacity,visibility] expressive:duration-base motion-reduce:transition-none"
              :data-current="i === index ? 'true' : 'false'"
            >{{ message }}</p>
          </div>
          <!-- Empty while it rotates by itself; filled when the person moves it, so a screen reader says the new message once. -->
          <p class="sr-only" aria-live="polite" data-part="live">{{ live }}</p>
        </template>
        <slot v-else />
      </div>
      <div v-if="rotates" class="flex shrink-0 items-center" data-part="rotate">
        <button type="button" data-part="previous" :class="[ROTATE_BUTTON, ring]" :aria-label="text('previous', 'Previous message')" @click="go(-1)">
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M11.78 5.22a.75.75 0 010 1.06L8.06 10l3.72 3.72a.75.75 0 11-1.06 1.06l-4.25-4.25a.75.75 0 010-1.06l4.25-4.25a.75.75 0 011.06 0z" clip-rule="evenodd" /></svg>
        </button>
        <button v-if="canPlay" type="button" data-part="toggle" :class="[ROTATE_BUTTON, ring]" :aria-label="manual ? text('play', 'Play') : text('pause', 'Pause')" @click="toggle">
          <svg v-if="manual" class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /></svg>
          <svg v-else class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg>
        </button>
        <button type="button" data-part="next" :class="[ROTATE_BUTTON, ring]" :aria-label="text('next', 'Next message')" @click="go(1)">
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M8.22 5.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
        </button>
      </div>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2 max-sm:order-1 max-sm:w-full max-sm:*:flex-1" data-part="actions"><slot name="actions" :close="close" /></div>
      <button
        v-if="canDismiss()"
        type="button"
        data-part="close"
        class="-m-1 grid size-8 shrink-0 place-items-center rounded-md opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="ring"
        :aria-label="config.t('ispa.banner.close', 'Close')"
        @click="close"
      >
        <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg>
      </button>
    </div>
  </div>
</template>
