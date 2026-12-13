<!--
  What it does: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
  How to use it: props modelValue, variant, title, dismissible, accent, message, description, showIcon; slots default, title, action; events update:modelValue, close.
  Footprint: fluid width; 40px high with a message only, 88px with a title and a description, no outer margin (Ant Design Vue 4 alert).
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
  /** The ant-design text: the message itself, or the heading when there is a description or slot content. */
  message: { type: String, default: '' },
  /** The ant-design text under the heading. The default slot overrides it. */
  description: { type: String, default: '' },
  /** False leaves the icon out. */
  showIcon: { type: Boolean, default: true },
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
  // `error` is the ant-design name of `danger`.
  const name = asked === 'error' ? 'danger' : asked
  return name in TONES ? name : 'default'
})
const tone = computed(() => TONES[variant.value]!)
const canDismiss = computed(() => props.dismissible || props.dismiss)
// With a description or slot content, `message` is the heading; alone it is the message, in normal weight, as
// ant-design shows it.
const hasBody = computed(() => Boolean(props.description || slots.default))
const heading = computed(() => props.title || (hasBody.value ? props.message : ''))
const hasTitle = computed(() => Boolean(heading.value || slots.title))
// A title makes the large box (ant-design `with-description`): 24px icon, 16px heading.
const rich = computed(() => hasTitle.value)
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
    class="i-alert rounded-md"
    :class="[tone.box, rich ? 'py-[17px] px-[25px]' : 'py-[9px] px-[13px]', accent ? ['border-l-4 rounded-l-none', tone.accent] : null]"
    :role="role"
  >
    <div class="flex" :class="rich ? 'items-start' : 'items-center'">
      <svg v-if="showIcon" class="shrink-0" :class="rich ? 'size-6' : 'size-4'" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[variant]" />
      </svg>
      <div class="min-w-0" :class="showIcon ? (rich ? 'ml-3' : 'ml-2') : null">
        <h3 v-if="hasTitle" class="m-0 p-0 text-base leading-6 font-medium" data-part="title">
          <slot name="title">{{ heading }}</slot>
        </h3>
        <div class="text-sm leading-[22px]" :class="hasTitle ? 'mt-2' : null" data-part="message">
          <slot>{{ description || (hasTitle ? '' : message) }}</slot>
        </div>
      </div>
      <div v-if="$slots.action" class="ml-auto shrink-0 pl-3" data-part="action"><slot name="action" /></div>
      <div v-if="canDismiss" class="pl-3" :class="$slots.action ? null : 'ml-auto'">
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
