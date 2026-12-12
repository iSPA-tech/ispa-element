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
import { CLOSE_ICON, STATUS_ICONS } from '../icons'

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
        <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[variant]" />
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
              <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
