<script setup lang="ts">
import { anchorTo, isUnderDialog, movePanelFocus, pickerPanelRecipe, pickerRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, nextTick, normalizeClass, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useIspaConfig } from '../config'
import { CONTROL_HEIGHT, controlSize, fieldWidth } from '../control-size'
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
  panelClass: { type: String, default: pickerPanelRecipe.flags!.padded as string },
  /** The field grows with its content (tags) instead of keeping the height of its size. */
  multiline: { type: Boolean, default: false },
  /** Why the typed text was not taken; shown under the field. */
  errorText: { type: String, default: '' },
  /** For `aria-multiselectable` on the panel. */
  multiselectable: { type: Boolean, default: false },
})
// `update:open` (false): a press outside, or Tab in the field; the second argument says which, because a press outside cancels. `escape`: close and focus the field. `leave`: Tab went past the last stop of the
// panel; close and focus the field at once (not on the next tick), so the browser's own Tab goes on from there.
const emit = defineEmits<{ 'update:open': [boolean, ('outside' | 'tab')?]; clear: []; escape: []; leave: [] }>()

const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelId = useId()
const errorId = useId()
const size = computed(() => controlSize(props.size))
// A width the page sets (w-64) must not push the page sideways on a small screen or with large text.
const capped = computed(() => !/(?:^|\s)!?(?:[\w-]+:)*max-w-/.test(normalizeClass(props.pageClass)))
const MIN_HEIGHT: Record<string, string> = { xs: 'min-h-6', sm: 'min-h-7', base: 'min-h-8', md: 'min-h-9', lg: 'min-h-10' }
const look = computed(() =>
  recipeClasses(pickerRecipe, {
    size: size.value,
    // With a message under it, the field keeps the height and the root grows.
    height: props.multiline || errorShown.value ? false : `h-${size.value}`,
    tone: props.disabled ? 'default' : props.status,
    disabled: props.disabled,
    capped: capped.value,
    clearable: props.canClear,
  }),
)
const panelLook = recipeClasses(pickerPanelRecipe).root

// The press that leaves the field also makes the message appear. The message moves what is under it, so it waits until the press has ended, or the
// button would not be under the pointer any more and get no click.
const errorShown = ref(props.errorText)
const RELEASES = ['pointerup', 'pointercancel', 'mouseup', 'dragend'] as const
const onRelease = () => void setTimeout(showError)
const unwait = () => RELEASES.forEach((type) => document.removeEventListener(type, onRelease, true))
function showError() {
  unwait()
  errorShown.value = props.errorText
}
watch(
  () => props.errorText,
  (text) => {
    if (!text || !document.querySelector(':active')) return showError()
    RELEASES.forEach((type) => document.addEventListener(type, onRelease, true))
  },
)
onBeforeUnmount(unwait)

let stopAnchor: (() => void) | null = null
const stop = () => {
  stopAnchor?.()
  stopAnchor = null
}
const onOutside = (event: Event) => {
  const target = event.target as Node
  if (root.value?.contains(target) || panel.value?.contains(target)) return
  emit('update:open', false, 'outside')
}
const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    // A dialog over the panel is the layer on top: the key is for it.
    if (panel.value && isUnderDialog(panel.value, event)) return
    event.preventDefault()
    event.stopPropagation()
    emit('escape')
  } else if (event.key === 'Tab' && panel.value?.contains(document.activeElement)) {
    if (movePanelFocus(panel.value, event.shiftKey)) event.preventDefault()
    else emit('leave')
  } else if (event.key === 'Tab' && root.value?.contains(document.activeElement)) emit('update:open', false, 'tab')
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
    class="i-picker group/picker"
    :class="[look.root, multiline ? MIN_HEIGHT[size] : null, errorShown ? 'flex-wrap' : null, fieldWidth(pageClass, `${width} in-[.ant-form-item]:w-full`)]"
    :data-size="size"
    :data-open="open ? '' : undefined"
  >
    <span
      :class="[look.parts.field, multiline ? 'flex-wrap self-stretch py-[3px]' : null, errorShown && !multiline ? CONTROL_HEIGHT[size] : null]"
      data-part="field"
      data-focus-ring
      :aria-disabled="disabled ? 'true' : undefined"
    >
      <slot :panel-id="panelId" :error-id="errorId" />
      <span :class="look.parts.suffix" data-part="suffix">
        <!-- The clear button takes the icon's place while the pointer is over the field, as in the select. -->
        <button
          v-if="canClear"
          type="button"
          tabindex="-1"
          :class="look.parts.clear"
          :aria-label="clearLabel"
          data-part="clear"
          @mousedown.prevent
          @click="emit('clear')"
        >
          <svg :class="look.parts['clear-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
        </button>
        <slot name="suffix">
          <svg :class="look.parts.icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="icon">
            <template v-if="icon === 'clock'"><circle cx="10" cy="10" r="7.25" /><path d="M10 5.5V10l3 2" /></template>
            <template v-else><rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 3v3M13 3v3" /></template>
          </svg>
        </slot>
      </span>
    </span>
    <span :id="errorId" :class="errorShown ? 'basis-full pt-1 text-xs text-danger-ink' : 'sr-only'" aria-live="polite" data-part="error">{{ errorShown }}</span>
    <Teleport :to="floatTarget(root)">
      <div
        v-if="open && !disabled"
        :id="panelId"
        ref="panel"
        class="i-picker-panel"
        :class="[panelLook, panelClass]"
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
