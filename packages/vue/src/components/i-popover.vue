<!--
  What it does: Panel with a title and content that opens beside an element on hover, click or focus.
  How to use it: props modelValue, title, placement, trigger, overlayClassName, overlayStyle, overlayInnerStyle; slots default, title, content; events update:modelValue, openChange.
  Footprint: fixed, min-width 177px when it has a title; padding 12px, radius 8px.
  Needs: none.
  Docs: https://element.ispa.tech/components/popover
-->
<script setup lang="ts">
import { popoverRecipe, recipeClasses, type Placement } from '@ispa-tech/element-core'
import { computed, shallowRef, useId, useSlots, watchPostEffect, type PropType } from 'vue'
import { applyImportant } from '../composables/modal-dialog'
import { triggerNames, useFloatingPanel } from '../overlays-float'
import { useOnPage } from '../composables/on-page'

const onPage = useOnPage()

// The component renders no element around the trigger, so attributes go to the panel.
defineOptions({ name: 'IPopover', inheritAttrs: false })

const props = defineProps({
  /** Controls the popover from outside (`v-model:open`). Left out, it opens and closes by itself. */
  modelValue: { type: Boolean, default: undefined },
  /** The heading. The `title` slot overrides it. */
  title: { type: String, default: '' },
  placement: { type: String as PropType<Placement>, default: 'top' },
  /**
   * What opens it: `hover`, `click`, `focus`, one name or a list. The default is `click`, which the keyboard and a finger
   * can reach; opened by a click, the focus moves to the first control of the panel and returns when it closes.
   */
  trigger: { type: [String, Array] as PropType<string | string[]>, default: 'click' },
  /** Class for the floating panel. */
  overlayClassName: { type: String, default: '' },
  /** Styles for the panel, set with `important`. The outer and inner styles are one panel here. */
  overlayStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
  overlayInnerStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'openChange'])
const slots = useSlots()
const titleId = useId()
const classes = recipeClasses(popoverRecipe)
const hasTitle = computed(() => Boolean(props.title || slots.title))

// Footprint: padding 12px, radius 8px, a 600 title 8px above the content, 177px wide at least.
const { shown, set, trigger, TriggerSlot, setPanel: floatPanel, stay, onPanelFocusout, closeSoon, floatTarget: target } = useFloatingPanel({
  props: {
    get modelValue() {
      return props.modelValue
    },
    get placement() {
      return props.placement
    },
  },
  triggers: () => triggerNames(props.trigger),
  enterDelay: 0.15,
  leaveDelay: 0.1,
  offset: 8,
  haspopup: 'dialog',
  emit: (open) => {
    emit('update:modelValue', open)
    emit('openChange', open)
  },
  // The panel is at the end of the page, so Tab from the trigger would not reach it.
  afterOpen: (how, panel) => {
    if (how === 'click') panel.querySelector<HTMLElement>(TABBABLE)?.focus({ preventScroll: true })
  },
})

const TABBABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
// Tab past either end goes back to the trigger and closes; going forward, the browser then moves on from the trigger.
function onPanelKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !triggerNames(props.trigger).includes('click')) return
  const stops = [...(panelEl.value?.querySelectorAll<HTMLElement>(TABBABLE) ?? [])]
  if (document.activeElement !== stops[event.shiftKey ? 0 : stops.length - 1]) return
  if (event.shiftKey) event.preventDefault()
  trigger()?.focus()
  set(false)
}

// The page's styles go on the panel with `important`; the outer and the inner style are one panel here.
const panelEl = shallowRef<HTMLElement | null>(null)
const setPanel = (el: unknown) => {
  panelEl.value = el as HTMLElement | null
  floatPanel(el)
}
let applied: string[] = []
watchPostEffect(() => {
  if (panelEl.value) applied = applyImportant(panelEl.value, { ...props.overlayStyle, ...props.overlayInnerStyle }, applied)
})
</script>

<template>
  <TriggerSlot><slot /></TriggerSlot>
  <Teleport v-if="onPage" :to="target()">
    <div
      v-if="shown"
      :ref="setPanel"
      class="i-popover"
      :class="[classes.root, overlayClassName]"
      role="dialog"
      :aria-labelledby="hasTitle ? titleId : undefined"
      v-bind="$attrs"
      @mouseenter="stay"
      @mouseleave="closeSoon"
      @focusin="stay"
      @focusout="onPanelFocusout"
      @keydown="onPanelKeydown"
    >
      <div v-if="hasTitle" :id="titleId" :class="classes.parts.title" data-part="title"><slot name="title">{{ title }}</slot></div>
      <div data-part="content"><slot name="content" /></div>
    </div>
  </Teleport>
</template>
