<!--
  What it does: Dialog over the page with a title, a body and OK and Cancel buttons, on a native modal dialog element.
  How to use it: props modelValue, title, width, footer, okText, cancelText, okType, okButtonProps, confirmLoading, maskClosable, destroyOnClose, centered, fullscreen, closable, keyboard, wrapClassName, bodyStyle; slots default, title, footer; events ok, cancel, afterClose, update:modelValue.
  Footprint: fixed, min-width 520px by default, at most the viewport width minus 32px, height the content; 100px from the top, or centered.
  Needs: button.
  Docs: https://element.ispa.tech/components/modal
-->
<script setup lang="ts">
import { modalRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, nextTick, onUpdated, ref, shallowRef, useAttrs, useId, useSlots, watch, watchPostEffect, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { applyImportant, cssLength, useModalDialog } from '../composables/modal-dialog'
import { CLOSE_ICON } from '../icons'
import { fieldWidth } from '../control-size'
import IButton from './i-button.vue'

// `class` and `style` go to the panel; `wrapClassName` goes to the dialog.
defineOptions({ name: 'IModal', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  /** A number is pixels; a string is any CSS length. */
  width: { type: [Number, String] as PropType<number | string>, default: 520 },
  /** Omitted: Cancel and OK. `null` or `false`: no footer. The `footer` slot replaces the buttons. */
  footer: { type: null as unknown as PropType<string | boolean | null | undefined>, default: undefined },
  okText: { type: String, default: '' },
  cancelText: { type: String, default: '' },
  /** `danger` is the filled red button; `default` is a plain OK. */
  okType: { type: String, default: 'primary' },
  okButtonProps: { type: Object as PropType<{ danger?: boolean; disabled?: boolean }>, default: undefined },
  confirmLoading: { type: Boolean, default: false },
  maskClosable: { type: Boolean, default: true },
  destroyOnClose: { type: Boolean, default: false },
  centered: { type: Boolean, default: false },
  /** The panel fills the viewport: no width, offset or radius, and the body takes the height and scrolls. */
  fullscreen: { type: Boolean, default: false },
  closable: { type: Boolean, default: true },
  keyboard: { type: Boolean, default: true },
  /** Class for the dialog root. */
  wrapClassName: { type: String, default: '' },
  bodyStyle: { type: Object as PropType<Record<string, string | number>>, default: undefined },
})

const emit = defineEmits(['ok', 'cancel', 'afterClose', 'update:modelValue'])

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

const hasTitle = computed(() => Boolean(props.title) || Boolean(slots.title))

function cancel(event: Event | null) {
  // While the OK is being saved the outcome is not known: closing now would look like a cancel that did not happen.
  if (props.confirmLoading) return
  emit('cancel', event)
  emit('update:modelValue', false)
}

const { setDialog, onCancel, onMousedown, onClick } = useModalDialog({
  open: () => props.modelValue,
  keyboard: () => props.keyboard,
  maskClosable: () => props.maskClosable,
  requestClose: () => cancel(null),
  changed: (open) => {
    if (open) return
    if (props.destroyOnClose) bodyOn.value = false
    // After the page has seen the dialog close and the body is gone.
    void nextTick(() => emit('afterClose'))
  },
})

// The width is an inline style set with `important`; a width class of the page wins over the default.
const panel = shallowRef<HTMLElement | null>(null)
const setPanel = (el: unknown) => {
  panel.value = el as HTMLElement | null
}
const body = shallowRef<HTMLElement | null>(null)
const setBody = (el: unknown) => {
  body.value = el as HTMLElement | null
}
function applyWidth() {
  const el = panel.value
  if (!el) return
  // A percentage is of the viewport (the wrap has no side padding); ours sits in a padded layout.
  const length = cssLength(props.width).replace(/^(\d+(?:\.\d+)?)%$/, '$1vw')
  const width = props.fullscreen ? '' : fieldWidth(attrs.class, length)
  if (width) el.style.setProperty('width', width, 'important')
  else el.style.removeProperty('width')
}
watchPostEffect(applyWidth)
onUpdated(applyWidth)
let bodyApplied: string[] = []
watchPostEffect(() => {
  if (body.value) bodyApplied = applyImportant(body.value, props.bodyStyle, bodyApplied)
})

const look = computed(() => recipeClasses(modalRecipe, { placement: props.fullscreen ? 'fullscreen' : props.centered ? 'centered' : 'top' }))
const showFooter = computed(() => props.footer !== null && props.footer !== false)
const danger = computed(() => props.okType === 'danger' || props.okButtonProps?.danger === true)
// A destructive OK is the dialog's primary action, so it is filled; only `okType="default"` stays outlined.
const okVariant = computed(() => (props.okType === 'primary' || props.okType === 'danger' ? 'primary' : 'default'))
// A name given without a title belongs to the dialog, not to the panel inside it.
const panelAttrs = computed(() => {
  const { 'aria-label': _label, 'aria-labelledby': _labelledby, ...rest } = attrs
  return rest
})
</script>

<template>
  <Teleport to="body">
    <!-- `cancel` is the browser's event for Escape: it is prevented, so the dialog closes only when the page says so. -->
    <dialog
      v-if="built"
      :ref="setDialog"
      class="i-modal"
      :class="[look.root, wrapClassName]"
      data-part="root"
      :aria-labelledby="hasTitle ? titleId : (attrs['aria-labelledby'] as string | undefined)"
      :aria-label="attrs['aria-label'] as string | undefined"
      @cancel="onCancel"
      @mousedown="onMousedown"
      @click="onClick"
    >
      <div :class="look.parts.wrap" data-mask data-part="wrap">
        <div :class="look.parts.layout" data-mask data-part="layout">
          <div
            v-bind="panelAttrs"
            :ref="setPanel"
            class="i-modal__panel"
            :class="look.parts.panel"
            data-part="panel"
          >
            <div v-if="hasTitle" :class="look.parts.header" data-part="header">
              <h2 :id="titleId" :class="look.parts.title" data-part="title">
                <slot name="title">{{ title }}</slot>
              </h2>
            </div>
            <div v-if="bodyOn" :ref="setBody" :class="[look.parts.body, !hasTitle && closable ? 'pe-8' : '']" data-part="body"><slot /></div>
            <div v-if="showFooter" :class="look.parts.footer" data-part="footer">
              <slot name="footer">
                <template v-if="typeof footer === 'string' && footer">{{ footer }}</template>
                <template v-else>
                  <IButton size="base" :disabled="confirmLoading" data-part="cancel" @click="cancel($event)">{{ cancelText || config.t('ispa.modal.cancel', 'Cancel') }}</IButton>
                  <IButton
                    size="base"
                    :variant="okVariant"
                    :danger="danger"
                    :loading="confirmLoading"
                    :disabled="okButtonProps?.disabled === true"
                    data-part="ok"
                    @click="emit('ok', $event)"
                  >
                    {{ okText || config.t('ispa.modal.ok', 'OK') }}
                  </IButton>
                </template>
              </slot>
            </div>
            <!-- Last in the DOM, so the browser's first focus goes to the first control of the body. -->
            <button
              v-if="closable"
              type="button"
              :disabled="confirmLoading"
              :class="look.parts.close"
              :aria-label="config.t('ispa.modal.close', 'Close')"
              data-part="close"
              @click="cancel($event)"
            >
              <svg :class="look.parts['close-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" /></svg>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
