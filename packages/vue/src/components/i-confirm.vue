<!--
  What it does: Host for confirmation dialogs raised from code, with a title, a message, and OK and Cancel buttons.
  How to use it: props none; slots none; events none.
  Footprint: fixed, min-width 416px, the viewport width minus 32px on a phone.
  Needs: button.
  Docs: https://element.ispa.io/components/confirm
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch, type FunctionalComponent, type VNode } from 'vue'
import { useIspaConfig } from '../config'
import { CONFIRM_POP, GLASS } from '../expressive-classes'
import { confirmStore, type ConfirmEntry } from '../confirm'
import { STATUS_ICONS } from '../icons'
import IButton from './i-button.vue'

defineOptions({ name: 'IConfirm' })

const config = useIspaConfig()
const store = confirmStore()
const id = useId()
const ids = { title: `${id}-title`, content: `${id}-content` }

const list = shallowRef<ConfirmEntry[]>([])
/** The dialog on top: the one raised last. */
const current = computed(() => list.value[list.value.length - 1] ?? null)
/** Id of the entry whose `onOk` promise is pending. */
const pending = ref<number | null>(null)
const loading = computed(() => current.value !== null && pending.value === current.value.id)
const danger = computed(() => current.value?.config.okType === 'danger' || current.value?.config.okButtonProps?.danger === true)
// Literal class names so the Tailwind scanner finds them. A question keeps the warning mark.
const ICONS: Record<string, { path: string; tone: string }> = {
  info: { path: STATUS_ICONS.info!, tone: 'text-info' },
  success: { path: STATUS_ICONS.success!, tone: 'text-success' },
  error: { path: STATUS_ICONS.danger!, tone: 'text-danger' },
}
const icon = computed(() => ICONS[current.value?.config.type ?? ''] ?? { path: STATUS_ICONS.warning!, tone: danger.value ? 'text-danger' : 'text-warning' })

// Renders a VNode passed as title or content.
const Content: FunctionalComponent<{ content: VNode }> = (props) => props.content
Content.props = ['content']

// The dialog element and the focus to return to live in plain variables: nothing here needs to trigger a render.
let dialog: HTMLDialogElement | null = null
const setDialog = (el: unknown) => {
  dialog = el as HTMLDialogElement | null
}
let returnTo: HTMLElement | null = null
let unsubscribe: (() => void) | null = null
const focusOk = () => dialog?.querySelector<HTMLElement>('[data-part="ok"]')?.focus()

// Open with the first dialog, close with the last. The browser's modal dialog gives the focus trap, the inert
// page behind and Escape; the focus goes back to where it was by hand as well, for browsers that lose it.
watch(
  () => current.value?.id ?? null,
  async (now, before) => {
    if (!dialog) return
    if (now !== null) {
      if (!dialog.open) {
        returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
        dialog.showModal()
      }
      await nextTick()
      // The focus starts on OK, so Enter confirms. A dialog that comes back from under another one gets it again.
      focusOk()
    } else if (before !== null) {
      if (dialog.open) dialog.close()
      const back = returnTo
      returnTo = null
      if (back?.isConnected) back.focus()
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  unsubscribe = store.subscribe((next) => {
    list.value = next
  })
})
onBeforeUnmount(() => {
  unsubscribe?.()
  unsubscribe = null
  if (dialog?.open) dialog.close()
  dialog = null
  returnTo = null
})

async function ok() {
  const entry = current.value
  if (!entry || loading.value) return
  try {
    const result = entry.config.onOk?.()
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      pending.value = entry.id
      await result
    }
    store.remove(entry.id)
  } catch {
    // A rejected or throwing onOk keeps the dialog open: the page shows its own error, and the person can retry
    // or cancel. The rejection is handled here, so nothing is reported as unhandled.
    await nextTick()
    if (current.value?.id === entry.id) focusOk()
  } finally {
    if (pending.value === entry.id) pending.value = null
    await nextTick()
    if (current.value?.id === entry.id) focusOk()
  }
}

function cancel() {
  const entry = current.value
  // While onOk is pending the outcome is not known yet: closing now would hide it.
  if (!entry || loading.value) return
  entry.config.onCancel?.()
  store.remove(entry.id)
}
</script>

<template>
  <!-- `cancel` is the browser's event for Escape. It is prevented, so the dialog closes only through the store. -->
  <dialog
    :ref="setDialog"
    class="i-confirm m-auto w-104 max-w-[calc(100vw-2rem)] rounded-xl bg-surface p-0 text-ink shadow-lg inset-ring inset-ring-border backdrop:bg-shade-strong open:animate-fade-in"
    :class="[CONFIRM_POP, GLASS]"
    role="alertdialog"
    :aria-labelledby="current?.config.title ? ids.title : undefined"
    :aria-describedby="current?.config.content ? ids.content : undefined"
    @cancel.prevent="cancel"
  >
    <div v-if="current" class="p-6">
      <div class="flex items-start gap-3">
        <svg class="mt-0.5 size-5 shrink-0" :class="icon.tone" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
          <path fill-rule="evenodd" clip-rule="evenodd" :d="icon.path" />
        </svg>
        <div class="min-w-0 flex-1 wrap-break-word">
          <h2 v-if="current.config.title" :id="ids.title" class="m-0 text-base font-semibold" data-part="title">
            <template v-if="typeof current.config.title === 'string'">{{ current.config.title }}</template>
            <Content v-else :content="current.config.title" />
          </h2>
          <div v-if="current.config.content" :id="ids.content" class="text-sm text-ink-muted" :class="current.config.title ? 'mt-2' : null" data-part="content">
            <template v-if="typeof current.config.content === 'string'">{{ current.config.content }}</template>
            <Content v-else :content="current.config.content" />
          </div>
        </div>
      </div>
      <div class="mt-6 flex flex-wrap justify-end gap-2" data-part="actions">
        <IButton v-if="current.config.okCancel !== false" size="md" :disabled="loading" data-part="cancel" @click="cancel">{{ current.config.cancelText || config.t('ispa.confirm.cancel', 'Cancel') }}</IButton>
        <IButton
          size="md"
          :variant="danger ? 'danger' : 'primary'"
          :loading="loading"
          :disabled="current.config.okButtonProps?.disabled === true"
          data-part="ok"
          @click="ok"
        >
          {{ current.config.okText || config.t('ispa.confirm.ok', 'OK') }}
        </IButton>
      </div>
    </div>
  </dialog>
</template>
