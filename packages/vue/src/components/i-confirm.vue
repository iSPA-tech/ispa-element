<!--
  What it does: Host for confirmation dialogs raised from code, with a title, a message, and OK and Cancel buttons.
  How to use it: props none; slots none; events none.
  Footprint: fixed, min-width 416px, the viewport width minus 32px on a phone.
  Needs: button.
  Docs: https://element.ispa.tech/components/confirm
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch, type FunctionalComponent, type VNode } from 'vue'
import { keepFocus, lockBodyScroll, onDialogEscape } from '../composables/modal-dialog'
import { useIspaConfig } from '../config'
import { CONFIRM_POP, GLASS } from '../expressive-classes'
import { confirmStore, type ConfirmEntry } from '../confirm'
import { STATUS_ICONS } from '../icons'
import IButton from './i-button.vue'

defineOptions({ name: 'IConfirm' })

const config = useIspaConfig()
const store = confirmStore()
const id = useId()
const ids = { title: `${id}-title`, content: `${id}-content`, field: `${id}-field` }

const list = shallowRef<ConfirmEntry[]>([])
/** The dialog on top: the one raised last. */
const current = computed(() => list.value[list.value.length - 1] ?? null)
/** Ids of the entries whose `onOk` promise is pending: a second dialog may be raised while the first one waits. */
const pending = ref(new Set<number>())
const loading = computed(() => current.value !== null && pending.value.has(current.value.id))
const danger = computed(() => current.value?.config.okType === 'danger' || current.value?.config.okButtonProps?.danger === true)
// Literal class names so the Tailwind scanner finds them. A question keeps the warning mark.
const ICONS: Record<string, { path: string; tone: string }> = {
  info: { path: STATUS_ICONS.info!, tone: 'text-info-mark' },
  success: { path: STATUS_ICONS.success!, tone: 'text-success-mark' },
  error: { path: STATUS_ICONS.danger!, tone: 'text-danger-mark' },
}
const icon = computed(() => ICONS[current.value?.config.type ?? ''] ?? { path: STATUS_ICONS.warning!, tone: danger.value ? 'text-danger-mark' : 'text-warning-mark' })

// Renders a VNode passed as title or content.
const Content: FunctionalComponent<{ content: VNode }> = (props) => props.content
Content.props = ['content']

// The dialog element and the focus to return to live in plain variables: nothing here needs to trigger a render.
let dialog: HTMLDialogElement | null = null
const setDialog = (el: unknown) => {
  dialog = el as HTMLDialogElement | null
}
let giveBack: ReturnType<typeof keepFocus> | null = null
let unsubscribe: (() => void) | null = null
let stopEscape: (() => void) | null = null
let unlock: (() => void) | null = null
const part = (name: string) => dialog?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null
// A destructive action starts on Cancel, so a second Enter does not delete; a neutral question starts on OK.
const focusAnswer = () => ((danger.value ? part('cancel') : null) ?? part('ok'))?.focus()
// With a text to type, the focus starts in the field.
const focusStart = () => {
  const field = part('field')
  if (field) field.focus()
  else focusAnswer()
}

// The text the person must type, trimmed; empty means the dialog asks for nothing.
const expected = computed(() => (current.value?.config.confirmText ?? '').trim())
const typed = ref('')
const matches = computed(() => expected.value === '' || typed.value.trim() === expected.value)
// The label is one string with a `{text}` place; the text to type is set in bold where it goes.
const label = computed(() => {
  const [before = '', after = ''] = config.t('ispa.confirm.type-to-confirm', 'Type {text} to confirm').split('{text}')
  return { before, after }
})

// Open with the first dialog, close with the last. The browser's modal dialog gives the focus trap, the inert
// page behind and Escape; the focus goes back to where it was by hand as well, for browsers that lose it.
watch(
  () => current.value?.id ?? null,
  async (now, before) => {
    if (!dialog) return
    if (now !== null) {
      if (!dialog.open) {
        giveBack = keepFocus(dialog)
        dialog.showModal()
        unlock = lockBodyScroll()
        stopEscape = onDialogEscape(dialog, cancel)
      }
      await nextTick()
      // The focus starts in the field, on Cancel (destructive) or on OK. A dialog that comes back from under another one gets it again.
      if (now !== before) typed.value = ''
      focusStart()
    } else if (before !== null) {
      stopEscape?.()
      stopEscape = null
      unlock?.()
      unlock = null
      if (dialog.open) dialog.close()
      giveBack?.()
      giveBack = null
    }
  },
  { flush: 'post' },
)

// The dialogs that left the list and whose `afterClose` has not run yet. While one is still open the page behind it cannot take the focus.
let closed: ConfirmEntry[] = []
function runAfterClose() {
  if (current.value) return
  const entries = closed
  closed = []
  for (const entry of entries) entry.config.afterClose?.()
}

onMounted(() => {
  unsubscribe = store.subscribe((next) => {
    const gone = list.value.filter((entry) => !next.some((one) => one.id === entry.id))
    list.value = next
    if (!gone.length) return
    closed.push(...gone)
    // After the watcher above has closed the dialog and given the focus back.
    void nextTick(runAfterClose)
  })
})
onBeforeUnmount(() => {
  unsubscribe?.()
  unsubscribe = null
  stopEscape?.()
  stopEscape = null
  unlock?.()
  unlock = null
  if (dialog?.open) dialog.close()
  dialog = null
  giveBack?.(true)
  giveBack = null
})

// The browser can close the dialog in spite of `cancel.prevent` (a second back gesture). An entry that is still there,
// because its `onOk` is pending, keeps it on screen.
async function onNativeClose() {
  await nextTick()
  if (!dialog || dialog.open || !current.value) return
  dialog.showModal()
  focusStart()
}

async function ok() {
  const entry = current.value
  if (!entry || loading.value || !matches.value) return
  try {
    const result = entry.config.onOk?.()
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      pending.value.add(entry.id)
      await result
    }
    store.remove(entry.id)
  } catch {
    // A rejected or throwing onOk keeps the dialog open: the page shows its own error, and the person can retry
    // or cancel. The rejection is handled here, so nothing is reported as unhandled.
  } finally {
    pending.value.delete(entry.id)
    await nextTick()
    if (current.value?.id === entry.id) focusAnswer()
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
    @close="onNativeClose"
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
          <div v-if="expected" class="mt-4" data-part="confirm-text">
            <label :for="ids.field" class="block text-sm text-ink">{{ label.before }}<strong class="font-semibold">{{ expected }}</strong>{{ label.after }}</label>
            <input
              :id="ids.field"
              v-model="typed"
              type="text"
              class="mt-2 block w-full rounded-md border-0 bg-surface px-3 py-2 text-sm text-ink inset-ring inset-ring-border-strong ring-focus/20 hover:inset-ring-ink-faint/60 focus:ring-3 focus:inset-ring-focus focus:outline-none"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              data-part="field"
              @keydown.enter.prevent="ok"
            />
          </div>
        </div>
      </div>
      <div class="mt-6 flex flex-wrap justify-end gap-2" data-part="actions">
        <IButton v-if="current.config.okCancel !== false" size="base" :disabled="loading" data-part="cancel" @click="cancel">{{ current.config.cancelText || config.t('ispa.confirm.cancel', 'Cancel') }}</IButton>
        <IButton
          size="base"
          variant="primary"
          :danger="danger"
          :loading="loading"
          :disabled="current.config.okButtonProps?.disabled === true || !matches"
          data-part="ok"
          @click="ok"
        >
          {{ current.config.okText || config.t('ispa.confirm.ok', 'OK') }}
        </IButton>
      </div>
    </div>
  </dialog>
</template>
