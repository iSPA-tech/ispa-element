<!--
  What it does: Small confirmation that opens beside the element that was clicked, with OK and Cancel.
  How to use it: props title, description, okText, cancelText, okType, okButtonProps, disabled, placement, open; slots default, title, description; events confirm, cancel, openChange, update:open.
  Footprint: fixed, min-width the content, at most 320px.
  Needs: button.
  Docs: https://element.ispa.tech/components/popconfirm
-->
<script setup lang="ts">
import { floatTarget } from '../overlays-float'
import { anchorTo, ownPanel, popconfirmRecipe, recipeClasses, type Placement, isImeKey } from '@ispa-tech/element-core'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useId, useSlots, watch, type PropType } from 'vue'
import { useTriggerElement } from '../composables/trigger'
import { useIspaConfig } from '../config'
import { STATUS_ICONS } from '../icons'
import IButton from './i-button.vue'
import { useOnPage } from '../composables/on-page'

const onPage = useOnPage()

// The component renders no element around the trigger, so attributes go to the panel.
defineOptions({ name: 'IPopconfirm', inheritAttrs: false })

const props = defineProps({
  /** The question. The `title` slot overrides it. */
  title: { type: String, default: '' },
  /** One more line under the question. The `description` slot overrides it. */
  description: { type: String, default: '' },
  okText: { type: String, default: '' },
  cancelText: { type: String, default: '' },
  okType: { type: String, default: 'primary' },
  okButtonProps: { type: Object as PropType<{ danger?: boolean; disabled?: boolean }>, default: undefined },
  /** A click on the trigger opens nothing. */
  disabled: { type: Boolean, default: false },
  placement: { type: String as PropType<Placement>, default: 'top' },
  /** Controls the popconfirm from outside (`v-model:open`). */
  open: { type: Boolean, default: undefined },
})

const emit = defineEmits(['confirm', 'cancel', 'openChange', 'update:open'])

const config = useIspaConfig()
const slots = useSlots()
const instance = getCurrentInstance()
const id = useId()
const ids = { title: `${id}-title`, description: `${id}-description` }

const inner = ref(false)
const shown = computed(() => props.open ?? inner.value)
const loading = ref(false)
const danger = computed(() => props.okType === 'danger' || props.okButtonProps?.danger === true)
const hasDescription = computed(() => Boolean(props.description || slots.description))
// The buttons are `i-button`s: of the recipe's looks only the icon tone is read here.
const look = computed(() => recipeClasses(popconfirmRecipe, { ok: danger.value ? 'danger' : 'primary' }))

function set(next: boolean) {
  if (next === shown.value) return
  inner.value = next
  emit('update:open', next)
  emit('openChange', next)
}
const toggle = () => {
  if (!props.disabled || shown.value) set(!shown.value)
}

const { trigger, TriggerSlot } = useTriggerElement((el, previous) => {
  previous?.removeEventListener('click', toggle)
  previous?.removeAttribute('aria-haspopup')
  previous?.removeAttribute('aria-expanded')
  el?.addEventListener('click', toggle)
  el?.setAttribute('aria-haspopup', 'dialog')
  el?.setAttribute('aria-expanded', String(shown.value))
})

// The panel and the positioning live in plain variables: none of it needs to trigger a render.
let panel: HTMLElement | null = null
let stopAnchor: (() => void) | null = null
const setPanel = (el: unknown) => {
  panel = el as HTMLElement | null
}
const button = (part: 'ok' | 'cancel') => panel?.querySelector<HTMLElement>(`[data-part="${part}"]`) ?? null
// A destructive action starts on Cancel, so a second Enter does not delete; a neutral question starts on OK.
const focusAnswer = () => button(danger.value ? 'cancel' : 'ok')?.focus()

// A press outside the panel and the trigger closes it. It is not a cancel: nothing was answered.
const onOutside = (event: Event) => {
  const target = event.target as Node | null
  if (!target || panel?.contains(target) || trigger()?.contains(target)) return
  set(false)
}

watch(
  shown,
  async (now, before) => {
    const el = trigger()
    el?.setAttribute('aria-expanded', String(now))
    stopAnchor?.()
    stopAnchor = null
    if (now) {
      document.addEventListener('pointerdown', onOutside, true)
      await nextTick()
      if (el && panel) {
        stopAnchor = anchorTo(el, panel, { placement: props.placement, offset: 8 })
        ownPanel(panel, el)
      }
      focusAnswer()
      // The button is disabled: the panel takes the focus, so Escape and Tab still reach it.
      if (panel && !panel.contains(document.activeElement)) panel.focus()
    } else {
      document.removeEventListener('pointerdown', onOutside, true)
      loading.value = false
      // Back to the trigger, unless the person has already moved on to something else.
      const active = document.activeElement
      if (before && (!active || active === document.body || !active.isConnected)) el?.focus()
    }
  },
  { flush: 'post' },
)

// How often the panel has closed: an answer that comes late is not for a panel that was opened again. Counted at once, not after the render.
let closes = 0
watch(shown, (now) => void (now || closes++), { flush: 'sync' })

onBeforeUnmount(() => {
  stopAnchor?.()
  stopAnchor = null
  document.removeEventListener('pointerdown', onOutside, true)
  panel = null
})

function onKeydown(event: KeyboardEvent) {
  if (isImeKey(event)) return
  if (event.key === 'Escape') {
    // Prevented as well as stopped: the browser would otherwise also cancel the dialog around the trigger.
    event.preventDefault()
    event.stopPropagation()
    set(false)
    trigger()?.focus()
    return
  }
  if (event.key !== 'Tab') return
  // Two buttons: Tab from the last goes to the first and back, so the focus stays in the panel while it is open.
  const stops = [button('cancel'), button('ok')].filter((el): el is HTMLElement => !!el && !el.hasAttribute('disabled'))
  if (!stops.length) return
  const at = stops.indexOf(document.activeElement as HTMLElement)
  event.preventDefault()
  stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]!.focus()
}

function cancel(event: MouseEvent) {
  if (loading.value) return
  emit('cancel', event)
  set(false)
  trigger()?.focus()
}

async function ok(event: MouseEvent) {
  if (loading.value) return
  // The listener is called directly, not through emit, because its return value matters: a promise keeps OK
  // busy until it settles.
  const before = closes
  const listener = instance?.vnode.props?.onConfirm as ((e: MouseEvent) => unknown) | Array<(e: MouseEvent) => unknown> | undefined
  try {
    const results = (Array.isArray(listener) ? listener : listener ? [listener] : []).map((fn) => fn(event))
    const pending = results.filter((r): r is PromiseLike<unknown> => !!r && typeof (r as PromiseLike<unknown>).then === 'function')
    if (pending.length) {
      loading.value = true
      await Promise.all(pending)
    }
  } catch {
    // Closed while it waited: the answer is not for the panel that may be open now.
    if (closes !== before) return
    // The page reports its own error. The panel stays open, as a confirm dialog does, so a failure does not look like success.
    loading.value = false
    await nextTick()
    if (shown.value) focusAnswer()
    return
  }
  // Closed while it waited: the person has moved on, and so has the focus.
  if (closes !== before || !shown.value) return
  set(false)
  trigger()?.focus()
}
</script>

<template>
  <TriggerSlot><slot /></TriggerSlot>
  <Teleport v-if="onPage" :to="floatTarget(trigger())">
    <div
      v-if="shown"
      :ref="setPanel"
      class="i-popconfirm"
      :class="look.root"
      role="dialog"
      tabindex="-1"
      :aria-labelledby="ids.title"
      :aria-describedby="hasDescription ? ids.description : undefined"
      v-bind="$attrs"
      @keydown="onKeydown"
    >
      <div :class="look.parts.body">
        <svg :class="look.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
          <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS.warning" />
        </svg>
        <div :class="look.parts.text">
          <div :id="ids.title" :class="look.parts.title" data-part="title"><slot name="title">{{ title }}</slot></div>
          <div v-if="hasDescription" :id="ids.description" :class="look.parts.description" data-part="description"><slot name="description">{{ description }}</slot></div>
        </div>
      </div>
      <div :class="look.parts.actions" data-part="actions">
        <IButton size="base" :disabled="loading" data-part="cancel" @click="cancel">{{ cancelText || config.t('ispa.popconfirm.cancel', 'Cancel') }}</IButton>
        <IButton size="base" variant="primary" :danger="danger" :loading="loading" :disabled="okButtonProps?.disabled === true" data-part="ok" @click="ok">
          {{ okText || config.t('ispa.popconfirm.ok', 'OK') }}
        </IButton>
      </div>
    </div>
  </Teleport>
</template>
