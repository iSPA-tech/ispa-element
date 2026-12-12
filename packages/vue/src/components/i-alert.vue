<!--
  What it does: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
  How to use it: props modelValue, variant, title, dismissible, accent; slots default, title; events update:modelValue, close.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/alert
-->
<script setup lang="ts">
import { computed, ref, useSlots, watch } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IAlert' })

const props = defineProps({
  /** Visible state (`v-model`). */
  modelValue: { type: Boolean, default: true },
  variant: { type: String, default: 'default' },
  /** Short heading, rendered as text. The `title` slot overrides it. */
  title: { type: String, default: '' },
  /** Show a button that hides the alert. */
  dismissible: { type: Boolean, default: false },
  /** Left border in the variant colour. */
  accent: { type: Boolean, default: false },
  /** @deprecated 0.x name of `variant`. */
  type: { type: String, default: undefined },
  /** @deprecated 0.x name of `dismissible`. */
  dismiss: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'close'])

const config = useIspaConfig()
const slots = useSlots()

// Literal class names so the Tailwind scanner finds them. `accent` is the left border colour.
const TONES: Record<string, { box: string; accent: string }> = {
  // The inset ring keeps a visible edge where the sunken surface equals the page background (dark theme).
  default: { box: 'bg-surface-sunken text-ink inset-ring inset-ring-border', accent: 'border-border-strong' },
  info: { box: 'bg-info-soft text-info-ink', accent: 'border-info' },
  success: { box: 'bg-success-soft text-success-ink', accent: 'border-success' },
  warning: { box: 'bg-warning-soft text-warning-ink', accent: 'border-warning' },
  danger: { box: 'bg-danger-soft text-danger-ink', accent: 'border-danger' },
}

// One 20 by 20 path per variant.
const ICONS: Record<string, string> = {
  default:
    'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z',
  info: 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z',
  success:
    'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z',
  warning:
    'M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z',
  danger:
    'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z',
}
const CLOSE =
  'M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z'

// The new prop wins; the 0.x alias applies while `variant` is at its default. Unknown values render as default.
const variant = computed(() => {
  const asked = props.variant !== 'default' ? props.variant : (props.type ?? 'default')
  return asked in TONES ? asked : 'default'
})
const tone = computed(() => TONES[variant.value]!)
const canDismiss = computed(() => props.dismissible || props.dismiss)
const hasTitle = computed(() => Boolean(props.title || slots.title))
// Announced at once only when the person must act.
const role = computed(() => (variant.value === 'danger' || variant.value === 'warning' ? 'alert' : 'status'))

// Local state, so the alert also hides when no v-model is bound.
const visible = ref(props.modelValue)
watch(
  () => props.modelValue,
  (next) => {
    visible.value = next
  },
)

function close(event: MouseEvent) {
  visible.value = false
  emit('update:modelValue', false)
  emit('close', event)
}
</script>

<template>
  <div
    v-if="visible"
    class="i-alert rounded-md p-4 mb-2"
    :class="[tone.box, accent ? ['border-l-4 rounded-l-none', tone.accent] : null]"
    :role="role"
  >
    <div class="flex">
      <svg class="size-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" clip-rule="evenodd" :d="ICONS[variant]" />
      </svg>
      <div class="ml-3 min-w-0">
        <h3 v-if="hasTitle" class="m-0 p-0 text-sm font-medium" data-part="title">
          <slot name="title">{{ title }}</slot>
        </h3>
        <div class="text-sm" :class="hasTitle ? 'mt-2' : null" data-part="message"><slot /></div>
      </div>
      <div v-if="canDismiss" class="ml-auto pl-3">
        <div class="-mx-1.5 -my-1.5">
          <button
            type="button"
            class="inline-flex cursor-pointer rounded-md p-1.5 hover:bg-current/10"
            :aria-label="config.t('ispa.alert.dismiss', 'Dismiss')"
            @click="close"
          >
            <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
