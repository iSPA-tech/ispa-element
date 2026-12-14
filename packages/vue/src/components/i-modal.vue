<!--
  What it does: Dialog over the page with a title, a body and OK and Cancel buttons, on a native modal dialog element.
  How to use it: props modelValue, title, width, footer, okText, cancelText, okType, okButtonProps, confirmLoading, maskClosable, destroyOnClose, centered, fullscreen, closable, keyboard, wrapClassName, bodyStyle; slots default, title, footer; events ok, cancel, afterClose, update:modelValue.
  Footprint: fixed, min-width 520px by default, at most the viewport width minus 32px, height the content; 100px from the top, or centered.
  Needs: button.
  Docs: https://element.ispa.io/components/modal
-->
<script setup lang="ts">
// Antd footprints (4.2.6): panel padding 20px 24px, radius 8px, header margin-bottom 8px, title 16px/600 with line
// height 1.5, body 14px/1.5715, footer margin-top 12px with 8px between buttons, close button 22px at 17px from the
// top and the end edge, 100px from the top unless centered, 24px below. The dark area is black at 45%, as ant-design's mask, in both themes.
import { MODAL_MASK, MODAL_POP } from '../expressive-classes'
import { computed, nextTick, onUpdated, ref, shallowRef, useAttrs, useId, useSlots, watch, watchPostEffect, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { applyImportant, cssLength, useModalDialog } from '../composables/modal-dialog'
import { CLOSE_ICON } from '../icons'
import { fieldWidth } from '../control-size'
import IButton from './i-button.vue'

// `class` and `style` go to the panel, as they do in ant-design; `wrapClassName` goes to the dialog.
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
  /** `danger` is ant-design's red default button (not filled); `default` is a plain OK. */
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
  // A percentage is of the viewport, as on ant-design's modal (its wrap has no side padding); ours sits in a padded layout.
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

// Fullscreen: the layout is as high as the viewport and has no side margin, so the body can scroll by itself.
const layoutClass = computed(() => (props.fullscreen ? 'h-full items-stretch' : props.centered ? 'items-center px-4 py-6' : 'items-start px-4 pt-[100px] pb-6'))
const showFooter = computed(() => props.footer !== null && props.footer !== false)
const danger = computed(() => props.okType === 'danger' || props.okButtonProps?.danger === true)
// ant-design: okType danger is the default button in red; a primary one is red only through okButtonProps.
const okVariant = computed(() => (props.okType === 'primary' ? 'primary' : 'default'))
</script>

<template>
  <Teleport to="body">
    <!-- `cancel` is the browser's event for Escape: it is prevented, so the dialog closes only when the page says so. -->
    <dialog
      v-if="built"
      :ref="setDialog"
      class="i-modal fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-black/45 p-0 text-ink open:animate-fade-in"
      :class="[MODAL_MASK, wrapClassName]"
      data-part="root"
      :aria-labelledby="hasTitle ? titleId : undefined"
      @cancel="onCancel"
      @mousedown="onMousedown"
      @click="onClick"
    >
      <div class="h-full overflow-y-auto" data-mask data-part="wrap">
        <div class="flex min-h-full justify-center" :class="layoutClass" data-mask data-part="layout">
          <div
            v-bind="attrs"
            :ref="setPanel"
            class="i-modal__panel relative min-w-0 bg-surface px-6 py-5 text-sm leading-[1.5715] text-ink shadow-lg"
            :class="[MODAL_POP, fullscreen ? 'flex h-full w-screen max-w-none flex-col rounded-none' : 'max-w-[calc(100vw-32px)] rounded-lg']"
            data-part="panel"
          >
            <div v-if="hasTitle" class="mb-2 shrink-0" data-part="header">
              <h2 :id="titleId" class="m-0 text-base leading-normal font-semibold wrap-break-word text-ink" data-part="title">
                <slot name="title">{{ title }}</slot>
              </h2>
            </div>
            <div v-if="bodyOn" :ref="setBody" class="wrap-break-word" :class="fullscreen ? 'min-h-0 flex-1 overflow-y-scroll' : null" data-part="body"><slot /></div>
            <div v-if="showFooter" class="mt-3 flex shrink-0 justify-end gap-2" data-part="footer">
              <slot name="footer">
                <template v-if="typeof footer === 'string' && footer">{{ footer }}</template>
                <template v-else>
                  <IButton size="base" data-part="cancel" @click="cancel($event)">{{ cancelText || config.t('ispa.modal.cancel', 'Cancel') }}</IButton>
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
              class="absolute end-[17px] top-[17px] flex size-[22px] items-center justify-center rounded-sm text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-ink motion-reduce:transition-none"
              :aria-label="config.t('ispa.modal.close', 'Close')"
              data-part="close"
              @click="cancel($event)"
            >
              <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" /></svg>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
