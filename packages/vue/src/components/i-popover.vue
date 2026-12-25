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

// The component renders no element around the trigger, so attributes go to the panel.
defineOptions({ name: 'IPopover', inheritAttrs: false })

const props = defineProps({
  /** Controls the popover from outside (`v-model:open`). Left out, it opens and closes by itself. */
  modelValue: { type: Boolean, default: undefined },
  /** The heading. The `title` slot overrides it. */
  title: { type: String, default: '' },
  placement: { type: String as PropType<Placement>, default: 'top' },
  /** What opens it: `hover`, `click`, `focus`, one name or a list. */
  trigger: { type: [String, Array] as PropType<string | string[]>, default: 'hover' },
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
const { shown, TriggerSlot, setPanel: floatPanel, stay, onPanelFocusout, closeSoon, floatTarget: target } = useFloatingPanel({
  props: {
    get modelValue() {
      return props.modelValue
    },
    get placement() {
      return props.placement
    },
  },
  triggers: () => triggerNames(props.trigger),
  enterDelay: 0.1,
  leaveDelay: 0.1,
  offset: 8,
  haspopup: 'dialog',
  emit: (open) => {
    emit('update:modelValue', open)
    emit('openChange', open)
  },
})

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
  <Teleport :to="target()">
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
    >
      <div v-if="hasTitle" :id="titleId" :class="classes.parts.title" data-part="title"><slot name="title">{{ title }}</slot></div>
      <div data-part="content"><slot name="content" /></div>
    </div>
  </Teleport>
</template>
