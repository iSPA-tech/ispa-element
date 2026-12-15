<!--
  What it does: The shared frame for an announcement strip, a cookie or consent notice and a corner pop-up, fixed to the window and remembered once dismissed; it carries no legal text.
  How to use it: props variant, placement, storageKey, dismissible, dismissFor, modelValue, label; slots default, actions; events update:modelValue, dismiss.
  Footprint: fluid, height its content; always fixed to the window, never in the page flow.
  Needs: none.
  Docs: https://element.ispa.io/components/banner
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { dismissBanner, isDismissed } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IBanner' })

const props = defineProps({
  /** `announcement`, `consent` or `popup`. */
  variant: { type: String, default: 'announcement' },
  /** `top`, `bottom`, `bottom-start` or `bottom-end`; empty takes the place of the variant. */
  placement: { type: String, default: '' },
  /** Remember a dismissal in `localStorage` under this key; empty stores nothing. */
  storageKey: { type: String, default: '' },
  /** Show a close button. */
  dismissible: { type: Boolean, default: true },
  /** Days to stay away after a dismissal; 0 means a year. */
  dismissFor: { type: Number, default: 0 },
  /** Whether it is open. Works with `v-model`. */
  modelValue: { type: Boolean, default: true },
  /** Accessible name. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', open: boolean): void; (e: 'dismiss'): void }>()

const config = useIspaConfig()
// Hidden until mounted: the server markup is the same for every visitor, so a cached page stays cacheable.
const visible = ref(false)
const kind = computed(() => (props.variant === 'consent' || props.variant === 'popup' ? props.variant : 'announcement'))
const place = computed(() => {
  if (['top', 'bottom', 'bottom-start', 'bottom-end'].includes(props.placement)) return props.placement
  return kind.value === 'announcement' ? 'top' : kind.value === 'consent' ? 'bottom' : 'bottom-end'
})
const placeClass = computed(
  () =>
    ({
      top: 'inset-x-0 top-0',
      bottom: 'inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)]',
      'bottom-start': 'bottom-4 left-4 max-w-sm',
      'bottom-end': 'right-4 bottom-4 max-w-sm',
    })[place.value],
)
const frame = computed(() =>
  kind.value === 'announcement' ? 'bg-primary text-on-primary' : 'rounded-xl bg-surface text-ink shadow-lg inset-ring inset-ring-border-strong m-4 sm:m-0',
)

function refresh() {
  visible.value = props.modelValue && !(props.storageKey && isDismissed(props.storageKey))
}
function close() {
  if (!visible.value) return
  visible.value = false
  if (props.storageKey) dismissBanner(props.storageKey, props.dismissFor)
  emit('update:modelValue', false)
  emit('dismiss')
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && kind.value !== 'consent') close()
}
onMounted(() => {
  refresh()
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
watch(() => props.modelValue, refresh)
</script>

<template>
  <div
    class="i-banner fixed z-1000 expressive:animate-pop-in"
    :class="placeClass"
    :hidden="!visible"
    :role="kind === 'announcement' ? 'region' : 'dialog'"
    :aria-modal="kind === 'announcement' ? undefined : 'false'"
    :aria-label="label || undefined"
    :data-variant="kind"
  >
    <div class="flex items-start gap-3 p-4 text-sm" :class="frame">
      <div class="min-w-0 flex-1" data-part="content"><slot /></div>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2" data-part="actions"><slot name="actions" :close="close" /></div>
      <button
        v-if="dismissible"
        type="button"
        data-part="close"
        class="-m-1 grid size-8 shrink-0 place-items-center rounded-md opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        :aria-label="config.t('ispa.banner.close', 'Close')"
        @click="close"
      >
        <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg>
      </button>
    </div>
  </div>
</template>
