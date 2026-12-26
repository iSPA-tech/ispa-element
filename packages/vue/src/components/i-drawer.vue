<!--
  What it does: Panel that slides in from an edge of the screen over the page, with a title, a body and an optional footer, on a native modal dialog element.
  How to use it: props modelValue, title, placement, width, height, footer, closable, maskClosable, destroyOnClose, keyboard, bodyStyle, headerStyle, maskStyle, contentWrapperStyle, rootClassName; slots default, title, extra, footer; events close, afterOpenChange, update:modelValue.
  Footprint: fixed, min-width 378px wide on the left and right, at most the viewport width, height the full height on the left and right; 378px on the top and bottom.
  Needs: none.
  Docs: https://element.ispa.tech/components/drawer
-->
<script setup lang="ts">
import { drawerRecipe, recipeClasses, recipeValue } from '@ispa-tech/element-core'
import { computed, onUpdated, ref, shallowRef, useAttrs, useId, useSlots, watch, watchPostEffect, type PropType } from 'vue'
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
const attrs = useAttrs()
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

// An unknown placement is the right edge.
const sideways = computed(() => ['left', 'right'].includes(recipeValue(drawerRecipe, 'placement', props.placement)))
const classes = computed(() => recipeClasses(drawerRecipe, { placement: props.placement }))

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
  if (sideways.value) {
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
      class="i-drawer"
      :class="[classes.root, rootClassName]"
      data-part="root"
      :aria-labelledby="hasTitle ? titleId : (attrs['aria-labelledby'] as string | undefined)"
      :aria-label="attrs['aria-label'] as string | undefined"
      @cancel="onCancel"
      @mousedown="onMousedown"
      @click="onClick"
    >
      <div :class="classes.parts.wrap" data-mask data-part="wrap">
        <div
          :ref="setPanel"
          class="i-drawer__panel"
          :class="classes.parts.panel"
          data-part="panel"
        >
          <div v-if="hasHeader" :ref="setHeader" :class="[classes.parts.header, closable ? 'pe-16' : '']" data-part="header">
            <h2 v-if="hasTitle" :id="titleId" :class="classes.parts.title" data-part="title">
              <slot name="title">{{ title }}</slot>
            </h2>
            <div v-if="hasExtra" :class="classes.parts.extra" data-part="extra"><slot name="extra" /></div>
          </div>
          <div v-if="bodyOn" :ref="setBody" :class="classes.parts.body" data-part="body"><slot /></div>
          <div v-if="hasFooter" :class="classes.parts.footer" data-part="footer"><slot name="footer">{{ footer }}</slot></div>
          <!-- Last in the DOM, so the browser's first focus goes to the first control of the drawer; drawn at the end of the header. -->
          <button
            v-if="closable"
            type="button"
            :class="classes.parts.close"
            :aria-label="config.t('ispa.drawer.close', 'Close')"
            data-part="close"
            @click="close($event)"
          >
            <svg :class="classes.parts['close-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" /></svg>
          </button>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
