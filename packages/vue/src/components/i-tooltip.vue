<!--
  What it does: Short hint that appears beside an element on hover and on keyboard focus.
  How to use it: props title, placement, open, mouseEnterDelay; slots default, title; events update:open, openChange.
  Footprint: fixed, min-width the text, at most 320px.
  Needs: none.
  Docs: https://element.ispa.tech/components/tooltip
-->
<script setup lang="ts">
import { floatTarget } from '../overlays-float'
import { anchorTo, recipeClasses, tooltipRecipe, type Placement, isImeKey } from '@ispa-tech/element-core'
import { computed, onBeforeUnmount, ref, useId, useSlots, watch, type PropType } from 'vue'
import { useTriggerElement } from '../composables/trigger'
import { useOnPage } from '../composables/on-page'

const onPage = useOnPage()

// The component renders no element around the trigger, so attributes go to the tooltip itself.
defineOptions({ name: 'ITooltip', inheritAttrs: false })

const props = defineProps({
  /** The hint. The `title` slot overrides it. */
  title: { type: String, default: '' },
  placement: { type: String as PropType<Placement>, default: 'top' },
  /** Controls the tooltip from outside (`v-model:open`). Left out, the tooltip opens and closes by itself. */
  open: { type: Boolean, default: undefined },
  /** Seconds the pointer rests on the trigger before the tooltip opens. */
  mouseEnterDelay: { type: Number, default: 0.1 },
})

const emit = defineEmits(['update:open', 'openChange'])

const slots = useSlots()
const { root: rootClass } = recipeClasses(tooltipRecipe)
const id = useId()
/** How long the pointer may be off both the trigger and the tooltip, on its way from one to the other. */
const LEAVE_DELAY = 100

const inner = ref(false)
const hasTitle = computed(() => Boolean(props.title || slots.title))
const shown = computed(() => (props.open ?? inner.value) && hasTitle.value)

let enterTimer: ReturnType<typeof setTimeout> | undefined
let leaveTimer: ReturnType<typeof setTimeout> | undefined
const clearTimers = () => {
  clearTimeout(enterTimer)
  clearTimeout(leaveTimer)
}
function set(next: boolean) {
  clearTimers()
  if (next === (props.open ?? inner.value)) return
  inner.value = next
  emit('update:open', next)
  emit('openChange', next)
}
const openSoon = () => {
  clearTimers()
  if (props.mouseEnterDelay > 0) enterTimer = setTimeout(() => set(true), props.mouseEnterDelay * 1000)
  else set(true)
}
const openNow = () => set(true)
const closeSoon = () => {
  clearTimers()
  leaveTimer = setTimeout(() => set(false), LEAVE_DELAY)
}
const stay = () => clearTimeout(leaveTimer)

const EVENTS: Array<[string, () => void]> = [
  ['mouseenter', openSoon],
  ['mouseleave', closeSoon],
  ['focusin', openNow],
  ['focusout', closeSoon],
]
// A disabled control is wrapped in a focusable span that takes the events (see the composable).
const { trigger, TriggerSlot } = useTriggerElement(
  (el, previous) => {
    for (const [name, handler] of EVENTS) {
      previous?.removeEventListener(name, handler)
      el?.addEventListener(name, handler)
    }
    previous?.removeAttribute('aria-describedby')
    place()
  },
  { wrapDisabled: true },
)

// The tooltip element and the positioning live in plain variables: none of it needs to trigger a render.
let floating: HTMLElement | null = null
let stopAnchor: (() => void) | null = null
const setFloating = (el: unknown) => {
  floating = el as HTMLElement | null
}
const onEscape = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || event.defaultPrevented || isImeKey(event)) return
  // Used up here, so the dialog around the trigger stays open: the next Escape is for the dialog.
  event.preventDefault()
  set(false)
}
/** Start or stop following the trigger, and say on the trigger what describes it. */
function place() {
  stopAnchor?.()
  stopAnchor = null
  const el = trigger()
  if (shown.value && el && floating) {
    stopAnchor = anchorTo(el, floating, { placement: props.placement, offset: 6 })
    el.setAttribute('aria-describedby', id)
    document.addEventListener('keydown', onEscape)
  } else {
    el?.removeAttribute('aria-describedby')
    document.removeEventListener('keydown', onEscape)
  }
}
// `onPage`: a tooltip that a server drew open has no panel to place before that.
watch([shown, onPage, () => props.placement], place, { flush: 'post' })

onBeforeUnmount(() => {
  clearTimers()
  stopAnchor?.()
  stopAnchor = null
  document.removeEventListener('keydown', onEscape)
  floating = null
})
</script>

<template>
  <TriggerSlot><slot /></TriggerSlot>
  <Teleport v-if="onPage" :to="floatTarget(trigger())">
    <!-- The pointer may rest on the tooltip: it stays open, so its text can be read and selected. -->
    <div
      v-if="shown"
      :id="id"
      :ref="setFloating"
      class="i-tooltip"
      :class="rootClass"
      role="tooltip"
      v-bind="$attrs"
      @mouseenter="stay"
      @mouseleave="closeSoon"
    >
      <slot name="title">{{ title }}</slot>
    </div>
  </Teleport>
</template>
