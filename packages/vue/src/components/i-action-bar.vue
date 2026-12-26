<!--
  What it does: A bar pinned to the bottom of the window that offers the next step for unsaved changes or for the rows that are selected.
  How to use it: props modelValue, variant, count, message; slots default, actions; events update:modelValue.
  Footprint: fluid, height its content; fixed to the bottom of the window, never in the page flow.
  Needs: none.
  Docs: https://element.ispa.tech/components/action-bar
-->
<script setup lang="ts">
import { actionBarRecipe, recipeClasses, releaseFocus, watchEdgeOffset } from '@ispa-tech/element-core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IActionBar' })

const props = defineProps({
  /** Whether the bar is shown. Works with `v-model`. */
  modelValue: { type: Boolean, default: false },
  /** `unsaved` or `bulk`. */
  variant: { type: String, default: 'unsaved' },
  /** How many rows are selected; used by `bulk`. */
  count: { type: Number, default: 0 },
  /** Replaces the default message. */
  message: { type: String, default: '' },
})
defineEmits<{ (e: 'update:modelValue', open: boolean): void }>()

const config = useIspaConfig()
const { root, parts } = recipeClasses(actionBarRecipe)
const text = computed(() => {
  if (props.message) return props.message
  if (props.variant === 'bulk') return config.t('ispa.action-bar.selected', '{n} selected').replace('{n}', String(Number.isFinite(props.count) ? props.count : 0))
  return config.t('ispa.action-bar.unsaved', 'You have unsaved changes')
})

// The height the bar takes, so the offline bar, the float buttons and the messages stack above it.
const bar = ref<HTMLElement | null>(null)
let stop: (() => void) | null = null
onMounted(() => (stop = watchEdgeOffset(bar.value!, '--ispa-action-bar-offset', 12)))
onBeforeUnmount(() => stop?.())

// The button that closes the bar is inside it: hand the focus back before the bar is hidden.
let returnTo: HTMLElement | null = null
function onFocusIn(event: FocusEvent) {
  const from = event.relatedTarget
  if (from instanceof HTMLElement && !bar.value?.contains(from)) returnTo = from
}
watch(
  () => props.modelValue,
  (open) => !open && bar.value && releaseFocus(bar.value, returnTo),
)
</script>

<template>
  <div
    ref="bar"
    class="i-action-bar"
    :class="root"
    :hidden="!modelValue"
    :inert="modelValue ? undefined : true"
    :data-variant="variant"
    @focusin="onFocusIn"
  >
    <div :class="parts.panel">
      <p :class="parts.message" role="status" aria-live="polite" data-part="message"><slot>{{ text }}</slot></p>
      <div v-if="$slots.actions" :class="parts.actions" data-part="actions"><slot name="actions" /></div>
    </div>
  </div>
</template>
