<script setup lang="ts">
import { anchorTo, movePanelFocus } from '@ispa-tech/element-core'
import { computed, nextTick, normalizeClass, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useIspaConfig } from '../config'
import { CONTROL_HEIGHT, controlSize, FIELD_BOX, FIELD_DISABLED, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, fieldWidth } from '../control-size'
import { GLASS, PANEL_POP } from '../expressive-classes'
import { CLOSE_ICON } from '../icons'
import { floatTarget } from '../overlays-float'

// The frame that the four pickers share: the field box, the suffix with the clear button, and the floating panel.
// The panel uses the same layer as a select (placement, top-layer target, pop-in and glass classes).

const props = defineProps({
  open: { type: Boolean, default: false },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  /** The page's own class on the root: a width in it replaces the default width. */
  pageClass: { type: [String, Array, Object], default: undefined },
  width: { type: String, default: 'w-48' },
  icon: { type: String, default: 'calendar' },
  canClear: { type: Boolean, default: false },
  clearLabel: { type: String, default: 'Clear' },
  panelLabel: { type: String, default: '' },
  /** `dialog` for a calendar; `tree` or `listbox` for the cascader's menu. */
  panelRole: { type: String, default: 'dialog' },
  panelClass: { type: String, default: 'p-3' },
  /** The field grows with its content (tags) instead of keeping the height of its size. */
  multiline: { type: Boolean, default: false },
  /** For `aria-multiselectable` on the panel. */
  multiselectable: { type: Boolean, default: false },
})
// `update:open` (false): a press outside, or Tab in the field. `escape`: close and focus the field. `leave`: Tab went past the last stop of the
// panel; close and focus the field at once (not on the next tick), so the browser's own Tab goes on from there.
const emit = defineEmits<{ 'update:open': [boolean]; clear: []; escape: []; leave: [] }>()

const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelId = useId()
const size = computed(() => controlSize(props.size))
const tone = computed(() => (props.disabled ? FIELD_TONE.default! : (FIELD_TONE[props.status] ?? FIELD_TONE.default!)))
// A width the page sets (w-64) must not push the page sideways on a small screen or with large text.
const capped = computed(() => (/(?:^|\s)!?(?:[\w-]+:)*max-w-/.test(normalizeClass(props.pageClass)) ? null : 'max-w-full'))
const MIN_HEIGHT: Record<string, string> = { xs: 'min-h-6', sm: 'min-h-7', base: 'min-h-8', md: 'min-h-9', lg: 'min-h-10' }
const PADDING: Record<string, string> = { xs: 'pl-2 pr-1.5', sm: 'pl-2 pr-1.5', base: 'pl-[11px] pr-2', md: 'pl-3 pr-2', lg: 'pl-3 pr-2.5' }

let stopAnchor: (() => void) | null = null
const stop = () => {
  stopAnchor?.()
  stopAnchor = null
}
const onOutside = (event: Event) => {
  const target = event.target as Node
  if (root.value?.contains(target) || panel.value?.contains(target)) return
  emit('update:open', false)
}
const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('escape')
  } else if (event.key === 'Tab' && panel.value?.contains(document.activeElement)) {
    if (movePanelFocus(panel.value, event.shiftKey)) event.preventDefault()
    else emit('leave')
  } else if (event.key === 'Tab' && root.value?.contains(document.activeElement)) emit('update:open', false)
}

watch(
  () => props.open,
  async (now) => {
    stop()
    if (!now) {
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('keydown', onKey, true)
      return
    }
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('keydown', onKey, true)
    await nextTick()
    const el = panel.value
    if (el && root.value) stopAnchor = anchorTo(root.value, el, { placement: 'bottom-start', offset: 4 })
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  stop()
  document.removeEventListener('pointerdown', onOutside, true)
  document.removeEventListener('keydown', onKey, true)
})

defineExpose({ root, panel, panelId })
</script>

<template>
  <span
    ref="root"
    class="i-picker group/picker relative inline-flex min-w-0 items-center align-middle"
    :class="[multiline ? MIN_HEIGHT[size] : CONTROL_HEIGHT[size], FIELD_TEXT[size], fieldWidth(pageClass, `${width} in-[.ant-form-item]:w-full`), capped]"
    :data-size="size"
    :data-open="open ? '' : undefined"
  >
    <span
      class="flex min-w-0 flex-1 items-center gap-1"
      :class="[FIELD_BOX, FIELD_RADIUS[size], PADDING[size], tone, disabled ? FIELD_DISABLED : null, multiline ? 'flex-wrap py-[3px]' : 'h-full']"
      data-part="field"
      data-focus-ring
      :aria-disabled="disabled ? 'true' : undefined"
    >
      <slot :panel-id="panelId" />
      <span class="ml-auto flex size-4 shrink-0 items-center justify-center text-ink-faint" data-part="suffix">
        <!-- The clear button takes the icon's place while the pointer is over the field, as in the select. -->
        <button
          v-if="canClear"
          type="button"
          tabindex="-1"
          class="hidden size-4 cursor-pointer items-center justify-center rounded-full group-hover/picker:flex hover:text-ink-muted"
          :aria-label="clearLabel"
          data-part="clear"
          @mousedown.prevent
          @click="emit('clear')"
        >
          <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
        </button>
        <slot name="suffix">
          <svg class="size-4" :class="canClear ? 'group-hover/picker:hidden' : null" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="icon">
            <template v-if="icon === 'clock'"><circle cx="10" cy="10" r="7.25" /><path d="M10 5.5V10l3 2" /></template>
            <template v-else><rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 3v3M13 3v3" /></template>
          </svg>
        </slot>
      </span>
    </span>
    <Teleport :to="floatTarget(root)">
      <div
        v-if="open && !disabled"
        :id="panelId"
        ref="panel"
        class="i-picker-panel fixed top-0 left-0 z-2100 max-w-[calc(100vw-1rem)] animate-fade-in overflow-x-auto not-data-placement:invisible rounded-lg bg-surface text-sm text-ink shadow-lg inset-ring inset-ring-border"
        :class="[panelClass, PANEL_POP, GLASS]"
        :role="panelRole"
        :aria-multiselectable="multiselectable ? 'true' : undefined"
        :aria-label="panelLabel || config.t('ispa.datepicker.calendar', 'Calendar')"
        @mousedown.prevent
      >
        <slot name="panel" />
      </div>
    </Teleport>
  </span>
</template>
