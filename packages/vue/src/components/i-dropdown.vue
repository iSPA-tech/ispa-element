<!--
  What it does: Menu or other panel that opens beside an element on hover, click or right click.
  How to use it: props modelValue, trigger, placement, disabled; slots default, overlay; events update:modelValue, openChange.
  Footprint: fixed, min-width the trigger, at most as wide as its content needs.
  Needs: none.
  Docs: https://element.ispa.tech/components/dropdown
-->
<script setup lang="ts">
import type { Placement } from '@ispa-tech/element-core'
import { provide, type PropType } from 'vue'
import { PANEL_POP } from '../expressive-classes'
import { triggerNames, useFloatingPanel } from '../overlays-float'
import { DROPDOWN_KEY } from '../overlays-menu'
import { useOnPage } from '../composables/on-page'

const onPage = useOnPage()

// The component renders no element around the trigger, so attributes go to the panel.
defineOptions({ name: 'IDropdown', inheritAttrs: false })

const props = defineProps({
  /** Controls the dropdown from outside (`v-model:open`). Left out, it opens and closes by itself. */
  modelValue: { type: Boolean, default: undefined },
  /** What opens it: `hover`, `click`, `contextmenu`, one name or a list. */
  trigger: { type: [String, Array] as PropType<string | string[]>, default: () => ['hover'] },
  placement: { type: String as PropType<Placement>, default: 'bottomLeft' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'openChange'])

// Footprint: the panel is as wide as the trigger at least and sits 4px away from it.
const { shown, set, TriggerSlot, setPanel, stay, closeSoon, floatTarget: target } = useFloatingPanel({
  props,
  triggers: () => triggerNames(props.trigger),
  enterDelay: 0.15,
  leaveDelay: 0.1,
  offset: 4,
  haspopup: 'menu',
  matchWidth: true,
  fitHeight: true,
  closeOnTab: true,
  keyboardOpen: true,
  emit: (open) => {
    emit('update:modelValue', open)
    emit('openChange', open)
  },
  // Opened with the keyboard: the first enabled item takes the focus. A mouse click leaves it on the trigger.
  afterOpen: (how, panel) => {
    if (how === 'keyboard') panel.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus()
  },
})

provide(DROPDOWN_KEY, { close: () => set(false) })
</script>

<template>
  <TriggerSlot><slot /></TriggerSlot>
  <Teleport v-if="onPage" :to="target()">
    <div v-if="shown" :ref="setPanel" class="i-dropdown fixed top-0 left-0 z-(--z-tip) w-max animate-fade-in *:max-h-(--ispa-available-height) *:overflow-y-auto *:overscroll-contain" :class="PANEL_POP" v-bind="$attrs" @mouseenter="stay" @mouseleave="closeSoon">
      <slot name="overlay" />
    </div>
  </Teleport>
</template>
