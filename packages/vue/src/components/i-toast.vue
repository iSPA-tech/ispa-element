<!--
  What it does: Host for short messages that stack in a corner and leave by themselves, raised from code with message or useToast.
  How to use it: props none; slots none; events none.
  Footprint: fixed, min-width full width up to 640px, 384px from 640px.
  Needs: none.
  Docs: https://element.ispa.tech/components/toast
-->
<script setup lang="ts">
import { createAnnouncer, hovers, runToastAction, type Toast } from '@ispa-tech/element-core'
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type FunctionalComponent } from 'vue'
import { useTopDialog } from '../composables/message-host'
import { useIspaConfig } from '../config'
import { EDGE_SLIDE, GLASS, STACK_MOVE } from '../expressive-classes'
import { CLOSE_ICON, STATUS_ICONS } from '../icons'
import { MESSAGE_CLOSE } from '../overlays-close'
import { useSwipeDismiss } from '../overlays-swipe'
import { followScreenLimit, TOAST_MAX, TOAST_MAX_NARROW, toastQueue, type ToastContent } from '../toast'

// The root is a `<Teleport>`, so the attributes go to the host by hand.
defineOptions({ name: 'IToast', inheritAttrs: false })

const config = useIspaConfig()
const queue = toastQueue()

const list = shallowRef<Toast<ToastContent>[]>([])
// Text of the two hidden live regions. They exist before any message, which is what makes a screen reader
// announce reliably; the visible messages are not live regions themselves.
const polite = ref('')
const assertive = ref('')
const sayPolite = createAnnouncer((text) => (polite.value = text))
const sayAssertive = createAnnouncer((text) => (assertive.value = text))

// Literal class names so the Tailwind scanner finds them.
const ICON_TONES: Record<string, string> = {
  info: 'text-info-mark',
  success: 'text-success-mark',
  warning: 'text-warning-mark',
  danger: 'text-danger-mark',
}

// Renders a VNode passed as content (a link, an Undo button).
const Content: FunctionalComponent<{ content: ToastContent }> = (props) => props.content
Content.props = ['content']

// Layout of the root: bottom right from 640px, full width along the bottom on a phone; only the messages take
// pointer events. (This note is not in the template: a comment at its root would make the root a fragment.)
let host: HTMLElement | null = null
const setHost = (el: unknown) => {
  host = el as HTMLElement | null
}
let unsubscribe: (() => void) | null = null
let stopLimit: (() => void) | null = null
// What has been announced, by toast id: a message is announced once, and again when it is replaced or counted again.
const announced = new Map<string, { content: ToastContent; count?: number }>()
const countText = (count: number) => config.t('ispa.toast.count', '{count} times').replace('{count}', String(count))

async function announce(toast: Toast<ToastContent>) {
  let text = typeof toast.content === 'string' ? toast.content : ''
  if (!text) {
    // VNode content: read the words it rendered.
    await nextTick()
    // Matched by dataset, not by a selector: an id is a caller's key and may hold any character.
    const el = Array.from(host?.querySelectorAll<HTMLElement>('[data-part="toast"]') ?? []).find((t) => t.dataset.id === toast.id)
    text = el?.querySelector('[data-part="content"]')?.textContent?.trim() ?? ''
  }
  if (toast.count) text = `${text}, ${countText(toast.count)}`
  ;(toast.variant === 'danger' ? sayAssertive : sayPolite).say(text)
}

// Focus must not be lost when the message that holds it is dismissed. `returnTo` is where the focus was before
// it entered the stack.
let returnTo: HTMLElement | null = null
function onFocusIn(event: FocusEvent) {
  const from = event.relatedTarget
  if (from instanceof HTMLElement && host && !host.contains(from)) returnTo = from
}
const toastElements = () => Array.from(host?.querySelectorAll<HTMLElement>('[data-part="toast"]') ?? [])

const holdsFocus = (id: string) => toastElements().some((el) => el.dataset.id === id && el.contains(document.activeElement))
/**
 * After the list changed: the message itself (replaced by key, and its focused button is gone), else the one that took
 * the place, else the one before, else where the focus came from.
 */
async function restoreFocus(id: string, index: number, next: Toast<ToastContent>[]) {
  await nextTick()
  const same = next.find((t) => t.id === id)
  if (same && holdsFocus(id)) return
  const target = same ?? next[index] ?? next[index - 1]
  if (target) {
    const el = toastElements().find((t) => t.dataset.id === target.id)
    el?.querySelector<HTMLElement>('[data-part="dismiss"]')?.focus()
    return
  }
  const back = returnTo
  returnTo = null
  if (back?.isConnected) back.focus()
  // Nothing to return to: release the focus, so it is not left on a message that is going away.
  else if (document.activeElement instanceof HTMLElement && host?.contains(document.activeElement)) document.activeElement.blur()
}

// While a modal dialog is open the host lives inside it: the page behind the dialog is covered and inert.
const dialog = useTopDialog(
  () => host,
  () => {
    for (const toast of list.value) if (!holdsFocus(toast.id)) queue.resume(toast.id, 'focus')
  },
)
onMounted(() => {
  // Before subscribing: the first list is already cut to this screen.
  stopLimit = followScreenLimit(queue, TOAST_MAX, TOAST_MAX_NARROW)
  unsubscribe = queue.subscribe((next) => {
    // Read before the list changes: the message that holds the focus.
    const focused = list.value.findIndex((t) => holdsFocus(t.id))
    const id = list.value[focused]?.id
    list.value = next
    if (id !== undefined) void restoreFocus(id, focused, next)
    const ids = new Set(next.map((t) => t.id))
    for (const id of announced.keys()) if (!ids.has(id)) announced.delete(id)
    for (const toast of next) {
      const said = announced.get(toast.id)
      if (said && said.content === toast.content && said.count === toast.count) continue
      announced.set(toast.id, { content: toast.content, count: toast.count })
      void announce(toast)
    }
  })
})
onBeforeUnmount(() => {
  unsubscribe?.()
  unsubscribe = null
  stopLimit?.()
  stopLimit = null
  sayPolite.stop()
  sayAssertive.stop()
  host = null
  returnTo = null
})

// The action button: run the action, then dismiss.
function act(toast: Toast<ToastContent>) {
  if (toast.action) runToastAction(toast.action)
  queue.dismiss(toast.id)
}

const { onPointerDown, onPointerMove, onPointerEnd } = useSwipeDismiss((id) => queue.dismiss(id))

// How much of the bottom edge the messages take, so a notification stack in the same corner sits above them.
const BLOCK = '--ispa-toast-block'
let observer: ResizeObserver | null = null
function measure() {
  const style = document.documentElement.style
  // The host's own 16px of padding at the bottom is shared with the stack above.
  if (list.value.length && host) style.setProperty(BLOCK, `${Math.max(0, host.offsetHeight - 16)}px`)
  else style.removeProperty(BLOCK)
}
watch(list, measure, { flush: 'post' })
onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !host) return
  observer = new ResizeObserver(measure)
  observer.observe(host)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  document.documentElement.style.removeProperty(BLOCK)
})
</script>

<template>
  <Teleport :to="dialog ?? 'body'" :disabled="!dialog">
    <div
      :ref="setHost"
      class="i-toast pointer-events-none fixed inset-x-0 top-auto bottom-(--ispa-action-bar-offset,0px) z-(--z-toast) m-0 h-auto w-auto border-0 bg-transparent overflow-visible p-4 sm:left-auto sm:w-104 sm:max-w-full"
      v-bind="$attrs"
      @focusin="onFocusIn"
    >
      <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-part="announcer">{{ polite }}</div>
      <div class="sr-only" role="alert" aria-live="assertive" aria-atomic="true" data-part="announcer">{{ assertive }}</div>
      <!-- Leaving: the entry animation is dropped first, because its filled end state would hold the opacity at 1. -->
      <TransitionGroup
        tag="div"
        class="flex flex-col gap-2"
        :role="list.length ? 'region' : undefined"
        :aria-label="list.length ? config.t('ispa.toast.label', 'Messages') : undefined"
        :move-class="STACK_MOVE"
        leave-active-class="animate-none transition-opacity duration-fast ease-standard"
        leave-to-class="opacity-0"
      >
        <div
          v-for="toast in list"
          :key="toast.id"
          class="pointer-events-auto flex translate-x-(--dx) touch-pan-y animate-slide-in items-start gap-3 rounded-lg bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border"
          :class="[EDGE_SLIDE, GLASS]"
          :data-id="toast.id"
          :data-variant="toast.variant"
          data-part="toast"
          @pointerenter="hovers($event) && queue.pause(toast.id)"
          @pointerleave="hovers($event) && queue.resume(toast.id)"
          @focusin="queue.pause(toast.id, 'focus')"
          @focusout="queue.resume(toast.id, 'focus')"
          @keydown.esc.prevent="queue.dismiss(toast.id)"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerEnd($event, toast.id)"
          @pointercancel="onPointerEnd($event, toast.id)"
        >
          <!-- motion-reduce: an endless spin never settles under the tokens clamp; the ring stands still there. -->
          <span
            v-if="toast.variant === 'loading'"
            class="m-0.5 size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent text-ink-muted motion-reduce:animate-none"
            aria-hidden="true"
            data-part="icon"
          />
          <svg v-else class="size-5 shrink-0" :class="ICON_TONES[toast.variant]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
            <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[toast.variant]" />
          </svg>
          <div class="min-w-0 flex-1 wrap-break-word" data-part="content">
            <template v-if="typeof toast.content === 'string'">{{ toast.content }}</template>
            <Content v-else :content="toast.content" />
          </div>
          <span v-if="toast.count" class="shrink-0 text-ink-muted tabular-nums" data-part="count">
            <span aria-hidden="true">×{{ toast.count }}</span><span class="sr-only">{{ countText(toast.count) }}</span>
          </span>
          <button
            v-if="toast.action"
            type="button"
            class="-my-1 inline-flex max-w-1/2 shrink-0 cursor-pointer rounded-md px-2 py-1 text-left font-medium text-primary-ink hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            data-part="action"
            @click="act(toast)"
          >
            {{ toast.action.label }}
          </button>
          <button
            type="button"
            :class="[MESSAGE_CLOSE, '-my-1.5 -me-1.5']"
            :aria-label="config.t('ispa.toast.dismiss', 'Dismiss')"
            data-part="dismiss"
            @click="queue.dismiss(toast.id)"
          >
            <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" />
            </svg>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
