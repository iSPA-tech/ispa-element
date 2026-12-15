<!--
  What it does: A bar pinned to the bottom of the window that offers the next step for unsaved changes or for the rows that are selected.
  How to use it: props modelValue, variant, count, message; slots default, actions; events update:modelValue.
  Footprint: fluid, height its content; fixed to the bottom of the window, never in the page flow.
  Needs: none.
  Docs: https://element.ispa.io/components/action-bar
-->
<script setup lang="ts">
import { computed } from 'vue'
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
const text = computed(() => {
  if (props.message) return props.message
  if (props.variant === 'bulk') return config.t('ispa.action-bar.selected', '{n} selected').replace('{n}', String(Number.isFinite(props.count) ? props.count : 0))
  return config.t('ispa.action-bar.unsaved', 'You have unsaved changes')
})
</script>

<template>
  <div
    class="i-action-bar fixed inset-x-4 bottom-4 z-1000 mx-auto max-w-2xl pb-[env(safe-area-inset-bottom)] expressive:animate-pop-in"
    :hidden="!modelValue"
    :inert="modelValue ? undefined : true"
    :data-variant="variant"
  >
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border-strong">
      <p class="m-0 min-w-0 flex-1 font-medium" role="status" aria-live="polite" data-part="message"><slot>{{ text }}</slot></p>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2" data-part="actions"><slot name="actions" /></div>
    </div>
  </div>
</template>
