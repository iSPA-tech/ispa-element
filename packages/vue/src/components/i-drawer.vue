<!--
  What it does: Panel that slides in from an edge of the screen over the page, with a title, a body and an optional footer, on a native modal dialog element.
  How to use it: props modelValue, title, placement, width, height, footer, closable, maskClosable, destroyOnClose, keyboard, bodyStyle, headerStyle, maskStyle, contentWrapperStyle, rootClassName; slots default, title, extra, footer; events close, afterOpenChange, update:modelValue.
  Footprint: fixed, min-width 378px wide on the left and right, at most the viewport width, height the full height on the left and right; 378px on the top and bottom.
  Needs: none.
  Docs: https://element.ispa.io/components/drawer
-->
<script setup lang="ts">
// Antd footprints (4.2.6): header padding 16px 24px with a bottom border, title 16px/600 line height 1.5, the close
// button before the title with 12px after it, body padding 24px, footer padding 8px 16px with a top border, 378px
// wide (or high). The dark area is black at 45%, as ant-design's mask, in both themes.
import { DRAWER_FROM, MODAL_MASK } from '../expressive-classes'
import { computed, onUpdated, ref, shallowRef, useId, useSlots, watch, watchPostEffect, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { applyImportant, cssLength, useModalDialog } from '../composables/modal-dialog'
import { CLOSE_ICON } from '../icons'

defineOptions({ name: 'IDrawer', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  /** Where it comes from: `right`, `left`, `top` or `bottom`. */
  placement: { type: String, default: 'right' },
  /** Width on the left and right: a number is pixels; a string is any CSS length. */
  width: { type: [Number, String] as PropType<number | string>, default: 378 },
  /** Height on the top and bottom. */
  height: { type: [Number, String] as PropType<number | string>, default: 378 },
  /** Text for the footer. The `footer` slot overrides it. */
  footer: { type: String, default: '' },
  closable: { type: Boolean, default: true },
  maskClosable: { type: Boolean, default: true },
  destroyOnClose: { type: Boolean, default: false },
  keyboard: { type: Boolean, default: true },
  bodyStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
  /** Styles for the header, the dark area (the dialog) and the panel, set with `important`. */
  headerStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
  maskStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
  contentWrapperStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
  /** Class for the dialog root. */
  rootClassName: { type: String, default: '' },
})

const emit = defineEmits(['close', 'afterOpenChange', 'update:modelValue'])

const config = useIspaConfig()
const slots = useSlots()
const id = useId()
const titleId = `${id}-title`

// The dialog is built the first time it opens and kept; the body goes on closing with `destroyOnClose`.
const built = ref(props.modelValue)
const bodyOn = ref(props.modelValue)
watch(
  () => props.modelValue,
  (now) => {
    if (now) built.value = bodyOn.value = true
  },
)

function close(event: Event | null) {
  emit('close', event)
  emit('update:modelValue', false)
}

const { setDialog, onCancel, onMousedown, onClick } = useModalDialog({
  open: () => props.modelValue,
  keyboard: () => props.keyboard,
  maskClosable: () => props.maskClosable,
  requestClose: () => close(null),
  changed: (open) => {
    if (!open && props.destroyOnClose) bodyOn.value = false
    emit('afterOpenChange', open)
  },
})

const sideways = computed(() => props.placement === 'left' || props.placement === 'right')
// Literal class names so the Tailwind scanner finds them. An unknown placement is the right edge, as in ant-design.
const PLACEMENT: Record<string, string> = {
  right: 'ml-auto h-full',
  left: 'mr-auto h-full',
  top: 'mb-auto w-full',
  bottom: 'mt-auto w-full',
}
const placementClass = computed(() => [PLACEMENT[props.placement] ?? PLACEMENT.right, DRAWER_FROM[props.placement] ?? DRAWER_FROM.right])

const root = shallowRef<HTMLElement | null>(null)
const setRoot = (el: unknown) => {
  root.value = el as HTMLElement | null
  setDialog(el)
}
const header = shallowRef<HTMLElement | null>(null)
const setHeader = (el: unknown) => {
  header.value = el as HTMLElement | null
}
let wrapperApplied: string[] = []
let maskApplied: string[] = []
let headerApplied: string[] = []

// Width or height is an inline style set with `important`.
const panel = shallowRef<HTMLElement | null>(null)
const setPanel = (el: unknown) => {
  panel.value = el as HTMLElement | null
}
function applySize() {
  const el = panel.value
  if (!el) return
  if (sideways.value || !(props.placement in PLACEMENT)) {
    el.style.setProperty('width', cssLength(props.width), 'important')
    el.style.removeProperty('height')
  } else {
    el.style.setProperty('height', cssLength(props.height), 'important')
    el.style.removeProperty('width')
  }
  // After the size, so a width of the page's own wins.
  wrapperApplied = applyImportant(el, props.contentWrapperStyle, wrapperApplied)
}
watchPostEffect(applySize)
watchPostEffect(() => {
  if (root.value) maskApplied = applyImportant(root.value, props.maskStyle, maskApplied)
})
watchPostEffect(() => {
  if (header.value) headerApplied = applyImportant(header.value, props.headerStyle, headerApplied)
})
onUpdated(applySize)
const body = shallowRef<HTMLElement | null>(null)
const setBody = (el: unknown) => {
  body.value = el as HTMLElement | null
}
let bodyApplied: string[] = []
watchPostEffect(() => {
  if (body.value) bodyApplied = applyImportant(body.value, props.bodyStyle, bodyApplied)
})

const hasTitle = computed(() => Boolean(props.title) || Boolean(slots.title))
const hasExtra = computed(() => Boolean(slots.extra))
const hasHeader = computed(() => hasTitle.value || hasExtra.value || props.closable)
const hasFooter = computed(() => Boolean(props.footer) || Boolean(slots.footer))
</script>

<template>
  <Teleport to="body">
    <!-- `cancel` is the browser's event for Escape: it is prevented, so the dialog closes only when the page says so. -->
    <dialog
      v-if="built"
      :ref="setRoot"
      class="i-drawer fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-black/45 p-0 text-ink open:animate-fade-in"
      :class="[MODAL_MASK, rootClassName]"
      data-part="root"
      :aria-labelledby="hasTitle ? titleId : undefined"
      @cancel="onCancel"
      @mousedown="onMousedown"
      @click="onClick"
    >
      <div class="flex size-full" data-mask data-part="wrap">
        <div
          :ref="setPanel"
          class="i-drawer__panel flex max-h-full max-w-full min-h-0 min-w-0 flex-col bg-surface text-sm leading-[1.5715] text-ink shadow-lg"
          :class="placementClass"
          data-part="panel"
        >
          <div v-if="hasHeader" :ref="setHeader" class="flex shrink-0 items-center border-b border-border px-6 py-4" data-part="header">
            <button
              v-if="closable"
              type="button"
              class="me-3 flex size-6 shrink-0 items-center justify-center rounded-sm text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-ink motion-reduce:transition-none"
              :aria-label="config.t('ispa.drawer.close', 'Close')"
              data-part="close"
              @click="close($event)"
            >
              <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" /></svg>
            </button>
            <h2 v-if="hasTitle" :id="titleId" class="m-0 min-w-0 flex-1 text-base leading-normal font-semibold wrap-break-word text-ink" data-part="title">
              <slot name="title">{{ title }}</slot>
            </h2>
            <div v-if="hasExtra" class="ms-auto shrink-0" data-part="extra"><slot name="extra" /></div>
          </div>
          <div v-if="bodyOn" :ref="setBody" class="min-h-0 flex-1 overflow-auto p-6 wrap-break-word" data-part="body"><slot /></div>
          <div v-if="hasFooter" class="shrink-0 border-t border-border px-4 py-2" data-part="footer"><slot name="footer">{{ footer }}</slot></div>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
