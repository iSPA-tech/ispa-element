<!--
  What it does: Host for notifications with a title, a description and an optional action, raised from code and stacked in a corner of the screen.
  How to use it: props none; slots none; events none.
  Footprint: fixed, min-width full width up to 640px, 384px from 640px.
  Needs: none.
  Docs: https://element.ispa.tech/components/notification
-->
<script setup lang="ts">
import { createAnnouncer, hovers, type Toast } from '@ispa-tech/element-core'
import { computed, isVNode, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, type FunctionalComponent, type VNode } from 'vue'
import { useTopDialog } from '../composables/message-host'
import { useIspaConfig } from '../config'
import { EDGE_SLIDE, GLASS } from '../expressive-classes'
import { CLOSE_ICON, STATUS_ICONS } from '../icons'
import { NOTIFICATION_MAX, NOTIFICATION_MAX_NARROW, notificationQueue, type NotificationContent, type NotificationPlacement } from '../notification'
import { MESSAGE_CLOSE } from '../overlays-close'
import { useSwipeDismiss } from '../overlays-swipe'
import { followScreenLimit, type ToastContent } from '../toast'

// The root is a `<Teleport>`, so the attributes go to the host by hand.
defineOptions({ name: 'INotification', inheritAttrs: false })

type Item = Toast<NotificationContent>

const config = useIspaConfig()
const queue = notificationQueue()

const list = shallowRef<Item[]>([])
// Text of the two hidden live regions. They exist before any notification, which is what makes a screen reader
// announce reliably; the visible notifications are not live regions themselves.
const polite = ref('')
const assertive = ref('')
const sayPolite = createAnnouncer((text) => (polite.value = text))
const sayAssertive = createAnnouncer((text) => (assertive.value = text))

// Literal class names so the Tailwind scanner finds them. On a phone every stack is full width, at the top or bottom.
const PLACEMENTS: Record<NotificationPlacement, string> = {
  top: 'inset-x-0 top-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2',
  topLeft: 'inset-x-0 top-0 sm:right-auto',
  topRight: 'inset-x-0 top-0 sm:left-auto',
  // A toast uses the bottom (the whole width on a phone, the right corner from 640px): these stacks sit above it.
  bottom: 'inset-x-0 bottom-0 mb-(--ispa-toast-block,0px) sm:left-1/2 sm:right-auto sm:mb-0 sm:-translate-x-1/2',
  bottomLeft: 'inset-x-0 bottom-0 mb-(--ispa-toast-block,0px) sm:right-auto sm:mb-0',
  bottomRight: 'inset-x-0 bottom-0 mb-(--ispa-toast-block,0px) sm:left-auto',
}
const ICON_TONES: Record<string, string> = {
  info: 'text-info-mark',
  success: 'text-success-mark',
  warning: 'text-warning-mark',
  danger: 'text-danger-mark',
}

/** The stacks that have something to show, in a fixed order. */
const stacks = computed(() =>
  (Object.keys(PLACEMENTS) as NotificationPlacement[])
    .map((placement) => ({ placement, items: list.value.filter((item) => item.content.placement === placement) }))
    .filter((stack) => stack.items.length),
)

// Renders a VNode passed as content, or the VNode a function returns (the action).
const Content: FunctionalComponent<{ content: ToastContent | (() => VNode) }> = (props) => (typeof props.content === 'function' ? props.content() : props.content)
Content.props = ['content']

let host: HTMLElement | null = null
const setHost = (el: unknown) => {
  host = el as HTMLElement | null
}
let unsubscribe: (() => void) | null = null
let stopLimit: (() => void) | null = null
// What has been announced, by id: a notification is announced once, and again when it is replaced or counted again.
const announced = new Map<string, { content: NotificationContent; count?: number }>()
const countText = (count: number) => config.t('ispa.notification.count', '{count} times').replace('{count}', String(count))
const elements = () => Array.from(host?.querySelectorAll<HTMLElement>('[data-part="notification"]') ?? [])
const elementOf = (id: string) => elements().find((el) => el.dataset.id === id)

async function announce(item: Item) {
  // Read the words that were rendered: the title and the description may be VNodes.
  await nextTick()
  const el = elementOf(item.id)
  const text = ['title', 'description']
    .map((part) => el?.querySelector(`[data-part="${part}"]`)?.textContent?.trim() ?? '')
    .concat(item.count ? countText(item.count) : '')
    .filter(Boolean)
    .join('. ')
  ;(item.variant === 'danger' ? sayAssertive : sayPolite).say(text)
}

// Focus must not be lost when the notification that holds it is dismissed. `returnTo` is where the focus was
// before it entered a stack.
let returnTo: HTMLElement | null = null
function onFocusIn(event: FocusEvent) {
  const from = event.relatedTarget
  if (from instanceof HTMLElement && host && !host.contains(from)) returnTo = from
}
const holdsFocus = (id: string) => elementOf(id)?.contains(document.activeElement) === true
/**
 * After the list changed: the notification itself (replaced by key, and its focused button is gone), else the one that
 * took the place, else the one before, else where the focus came from.
 */
async function restoreFocus(id: string, index: number, next: Item[]) {
  await nextTick()
  const same = next.find((item) => item.id === id)
  if (same && holdsFocus(id)) return
  const target = same ?? next[index] ?? next[index - 1]
  if (target) {
    elementOf(target.id)?.querySelector<HTMLElement>('[data-part="dismiss"]')?.focus()
    return
  }
  const back = returnTo
  returnTo = null
  if (back?.isConnected) back.focus()
  else if (document.activeElement instanceof HTMLElement && host?.contains(document.activeElement)) document.activeElement.blur()
}

// While a modal dialog is open the host lives inside it: the page behind the dialog is covered and inert.
const dialog = useTopDialog(
  () => host,
  () => {
    for (const item of list.value) if (!holdsFocus(item.id)) queue.resume(item.id, 'focus')
  },
)
onMounted(() => {
  // Before subscribing: the first list is already cut to this screen.
  stopLimit = followScreenLimit(queue, NOTIFICATION_MAX, NOTIFICATION_MAX_NARROW)
  unsubscribe = queue.subscribe((next) => {
    // Read before the list changes: the notification that holds the focus.
    const focused = list.value.findIndex((item) => holdsFocus(item.id))
    const id = list.value[focused]?.id
    list.value = next
    if (id !== undefined) void restoreFocus(id, focused, next)
    const ids = new Set(next.map((item) => item.id))
    for (const id of announced.keys()) if (!ids.has(id)) announced.delete(id)
    for (const item of next) {
      const said = announced.get(item.id)
      if (said && said.content === item.content && said.count === item.count) continue
      announced.set(item.id, { content: item.content, count: item.count })
      void announce(item)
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

const { onPointerDown, onPointerMove, onPointerEnd } = useSwipeDismiss((id) => queue.dismiss(id))
const isText = (content: unknown): content is string => typeof content === 'string'
const hasContent = (content: unknown) => isText(content) || isVNode(content) || typeof content === 'function'
</script>

<template>
  <Teleport :to="dialog ?? 'body'" :disabled="!dialog">
    <div :ref="setHost" class="i-notification pointer-events-none fixed inset-0 z-(--z-toast) m-0 h-auto w-auto border-0 bg-transparent overflow-visible p-0" v-bind="$attrs" @focusin="onFocusIn">
      <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-part="announcer">{{ polite }}</div>
      <div class="sr-only" role="alert" aria-live="assertive" aria-atomic="true" data-part="announcer">{{ assertive }}</div>
      <div
        v-for="stack in stacks"
        :key="stack.placement"
        class="absolute flex max-h-full flex-col gap-2 overflow-y-auto overscroll-contain p-4 *:shrink-0 sm:w-104 sm:max-w-full"
        :class="PLACEMENTS[stack.placement]"
        :data-placement="stack.placement"
        data-part="stack"
      >
        <div
          v-for="item in stack.items"
          :key="item.id"
          class="pointer-events-auto flex translate-x-(--dx) touch-pan-y animate-slide-in items-start gap-3 rounded-lg bg-surface p-4 text-sm text-ink shadow-lg inset-ring inset-ring-border"
          :class="[EDGE_SLIDE, GLASS]"
          :data-id="item.id"
          :data-type="item.content.type"
          data-part="notification"
          @pointerenter="hovers($event) && queue.pause(item.id)"
          @pointerleave="hovers($event) && queue.resume(item.id)"
          @focusin="queue.pause(item.id, 'focus')"
          @focusout="queue.resume(item.id, 'focus')"
          @keydown.esc.prevent="queue.dismiss(item.id)"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerEnd($event, item.id)"
          @pointercancel="onPointerEnd($event, item.id)"
        >
          <svg
            v-if="item.content.type !== 'default'"
            class="size-5 shrink-0"
            :class="ICON_TONES[item.content.type]"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
            data-part="icon"
          >
            <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[item.content.type]" />
          </svg>
          <div class="min-w-0 flex-1 wrap-break-word">
            <div class="font-medium" data-part="title">
              <template v-if="isText(item.content.title)">{{ item.content.title }}</template>
              <Content v-else :content="item.content.title" />
            </div>
            <div v-if="hasContent(item.content.description)" class="mt-1 text-ink-muted" data-part="description">
              <template v-if="isText(item.content.description)">{{ item.content.description }}</template>
              <Content v-else :content="item.content.description!" />
            </div>
            <div v-if="hasContent(item.content.btn)" class="mt-3" data-part="action">
              <template v-if="isText(item.content.btn)">{{ item.content.btn }}</template>
              <Content v-else :content="item.content.btn!" />
            </div>
          </div>
          <span v-if="item.count" class="shrink-0 text-ink-muted tabular-nums" data-part="count">
            <span aria-hidden="true">×{{ item.count }}</span><span class="sr-only">{{ countText(item.count) }}</span>
          </span>
          <button
            type="button"
            :class="[MESSAGE_CLOSE, '-my-1.5 -me-1.5']"
            :aria-label="config.t('ispa.notification.dismiss', 'Dismiss')"
            data-part="dismiss"
            @click="queue.dismiss(item.id)"
          >
            <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
