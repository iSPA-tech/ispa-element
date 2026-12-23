<!--
  What it does: Small pill label in a status colour, with an optional leading dot and an optional remove button.
  How to use it: props variant, size, dot, dismissible; slots default; events click, dismiss.
  Footprint: fixed, height 20px sm, 24px md, 32px lg.
  Needs: none.
  Docs: https://element.ispa.io/components/badge
-->
<script setup lang="ts">
import { computed } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IBadge' })

const props = defineProps({
  /** Null: the 0.x `type` when it is given, else `default`. */
  variant: { type: String, default: null },
  size: { type: String, default: 'md' },
  /** Leading dot in the text colour. */
  dot: { type: Boolean, default: false },
  /** End with a remove button. */
  dismissible: { type: Boolean, default: false },
  /** @deprecated 0.x name of `variant`. */
  type: { type: String, default: undefined },
  /** @deprecated 0.x name of `dismissible`. */
  dismiss: { type: Boolean, default: false },
})

// `click` is declared, so a listener on the badge only hears the remove button (0.x behaviour).
const emit = defineEmits(['click', 'dismiss'])

const config = useIspaConfig()

// Literal class names so the Tailwind scanner finds them.
const TONES: Record<string, string> = {
  default: 'bg-surface border-border-strong text-ink',
  // Bordered, so it keeps an edge where the sunken surface equals the page background (dark theme).
  secondary: 'bg-surface-sunken border-border text-ink',
  primary: 'bg-primary-soft border-transparent text-primary-ink',
  success: 'bg-success-soft border-transparent text-success-ink',
  warning: 'bg-warning-soft border-transparent text-warning-ink',
  danger: 'bg-danger-soft border-transparent text-danger-ink',
  info: 'bg-info-soft border-transparent text-info-ink',
}
// Paddings and text sizes are the 0.x ones.
const SIZES: Record<string, string> = {
  sm: 'px-2 py-0 text-sm',
  md: 'px-3 py-0.5 text-sm',
  lg: 'px-4 py-1 text-base',
}

// The new prop wins; the 0.x alias applies while `variant` is not given. Unknown values render as default: pages pass
// values that come from data, so only the names above count (`constructor` is not one).
const tone = computed(() => {
  const asked = props.variant ?? props.type ?? 'default'
  return Object.hasOwn(TONES, asked) ? TONES[asked] : TONES.default
})
const size = computed(() => (Object.hasOwn(SIZES, props.size) ? props.size : 'md'))
const canDismiss = computed(() => props.dismissible || props.dismiss)

function remove(event: MouseEvent) {
  emit('click', event)
  emit('dismiss', event)
}
</script>

<template>
  <span
    class="i-badge relative inline-flex items-center rounded-full border font-medium"
    :class="[tone, SIZES[size], canDismiss ? 'pr-1' : null, dot ? (size === 'lg' ? 'pl-2.5' : 'pl-2') : null]"
  >
    <svg
      v-if="dot"
      class="-ml-0.5 mr-1.5"
      :class="size === 'lg' ? 'size-2.5' : 'size-2'"
      fill="currentColor"
      viewBox="0 0 8 8"
      aria-hidden="true"
    >
      <circle cx="4" cy="4" r="3" />
    </svg>
    <slot />
    <!-- after:-inset-1 widens the pointer target to 24px without changing the 16px drawing. -->
    <button
      v-if="canDismiss"
      type="button"
      class="relative ml-0.5 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-current/15 after:absolute after:-inset-1"
      :aria-label="config.t('ispa.badge.remove', 'Remove')"
      @click="remove"
    >
      <svg class="size-2" stroke="currentColor" fill="none" viewBox="0 0 8 8" aria-hidden="true">
        <path stroke-linecap="round" stroke-width="1.5" d="M1 1l6 6m0-6L1 7" />
      </svg>
    </button>
  </span>
</template>
