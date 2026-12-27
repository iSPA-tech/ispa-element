<!-- The edit dialog pattern without any field: load, save once, retry, field errors, ask before changes are lost. -->
<script setup lang="ts" generic="T extends object">
import { IAlert, IButton, IForm, IModal, ISpin } from '@ispa-tech/element-vue'
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue'
import { ClearIcon, RetryIcon, SaveIcon, TrashIcon } from '../icons'

type Errors = Record<string, string | undefined>

const props = defineProps<{
  open: boolean
  /** The record to load, or `null` to start a new one from `blank`. */
  recordId: string | number | null
  title: string
  width?: number
  /** Prefixes the control ids. */
  name?: string
  text: {
    loading: string
    loadFailed: string
    cancel: string
    retry: string
    save: string
    saveFailed: string
    discardTitle: string
    discardBody: string
    keep: string
    discard: string
  }
  blank: () => T
  load: (id: string | number, signal: AbortSignal) => Promise<T>
  save: (draft: T) => Promise<unknown>
  /** Form rules. A rule that compares two values reads them from `draft`. */
  rules?: (draft: T) => Record<string, unknown[]>
  /** What a rejected save says: errors for fields, or a message in place of `text.saveFailed`. */
  readError?: (error: unknown) => { fields?: Errors; message?: string } | undefined
  onClose: () => void
  onSaved: (result: any) => void
  /** Runs once the dialog has left the screen. Use it to put the focus back. */
  onAfterClose?: () => void
}>()

defineSlots<{ default(slot: { draft: T; saving: boolean; errors: Errors }): unknown }>()

const draft = ref(props.blank()) as Ref<T>
const original = ref('')
const state = ref<'loading' | 'failed' | 'ready'>('loading')
const saving = ref(false)
const saveFailed = ref(false)
const saveMessage = ref('')
const errors = ref<Errors>({})
/** The values the field errors were given for. */
const rejected = shallowRef<Record<string, unknown>>({})
const asking = ref(false)
const fields = ref<HTMLElement>()

let latest = 0
let controller: AbortController | undefined

async function start() {
  const request = ++latest
  controller?.abort()
  controller = new AbortController()
  state.value = 'loading'
  saveFailed.value = false
  asking.value = false
  errors.value = {}
  try {
    const record = props.recordId === null ? props.blank() : await props.load(props.recordId, controller.signal)
    if (request !== latest) return
    draft.value = { ...record }
    original.value = JSON.stringify(draft.value)
    state.value = 'ready'
    await nextTick()
    // The dialog opened before the fields existed, so the focus is moved by hand.
    fields.value?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled]), [role="combobox"]')?.focus()
  } catch {
    if (request === latest) state.value = 'failed'
  }
}
watch(
  [() => props.open, () => props.recordId],
  ([open]) => {
    if (open) void start()
    else {
      latest++
      controller?.abort()
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => controller?.abort())

// A server message about a value goes away when the value changes.
watch(
  () => draft.value,
  (value) => {
    for (const [key, old] of Object.entries(rejected.value)) {
      if ((value as Record<string, unknown>)[key] !== old) delete errors.value[key]
    }
  },
  { deep: true },
)

const dirty = computed(() => state.value === 'ready' && JSON.stringify(draft.value) !== original.value)

function requestClose() {
  // While a save runs the answer is still on its way, so the dialog stays.
  if (saving.value) return
  if (dirty.value) asking.value = true
  else props.onClose()
}
function discard() {
  asking.value = false
  props.onClose()
}

async function submit() {
  if (saving.value) return
  saving.value = true
  saveFailed.value = false
  errors.value = {}
  const sent = { ...draft.value } as Record<string, unknown>
  try {
    props.onSaved(await props.save(sent as T))
  } catch (error) {
    const read = props.readError?.(error)
    if (read?.fields) {
      errors.value = { ...read.fields }
      rejected.value = Object.fromEntries(Object.keys(read.fields).map((key) => [key, sent[key]]))
    } else {
      saveMessage.value = read?.message ?? props.text.saveFailed
      saveFailed.value = true
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <i-modal :model-value="open" :title="title" :width="width" :footer="null" destroy-on-close @cancel="requestClose" @after-close="onAfterClose?.()">
    <div v-if="state === 'loading'" class="py-8 text-center" role="status">
      <i-spin :tip="text.loading" />
    </div>

    <template v-else-if="state === 'failed'">
      <i-alert variant="danger" :message="text.loadFailed" />
      <div class="mt-4 flex flex-wrap justify-end gap-2">
        <i-button :icon="ClearIcon" @click="requestClose">{{ text.cancel }}</i-button>
        <i-button variant="primary" :icon="RetryIcon" data-test="load-retry" @click="start">{{ text.retry }}</i-button>
      </div>
    </template>

    <i-form v-else :name="name" :model="(draft as Record<string, unknown>)" :rules="(rules?.(draft) as any)" layout="vertical" @finish="submit">
      <i-alert v-if="saveFailed" variant="danger" :message="saveMessage" class="mb-4">
        <template #action>
          <i-button native-type="submit" :icon="RetryIcon" :loading="saving" data-test="save-retry">{{ text.retry }}</i-button>
        </template>
      </i-alert>
      <div ref="fields">
        <slot :draft="draft" :saving="saving" :errors="errors" />
      </div>
      <div class="flex flex-wrap justify-end gap-2">
        <i-button :icon="ClearIcon" data-test="cancel" @click="requestClose">{{ text.cancel }}</i-button>
        <i-button native-type="submit" variant="primary" :icon="SaveIcon" :loading="saving" data-test="save">{{ text.save }}</i-button>
      </div>
    </i-form>
  </i-modal>

  <i-modal :model-value="asking" :title="text.discardTitle" :width="420" :footer="null" @cancel="asking = false">
    <p>{{ text.discardBody }}</p>
    <div class="mt-4 flex flex-wrap justify-end gap-2">
      <i-button data-test="keep" @click="asking = false">{{ text.keep }}</i-button>
      <i-button danger :icon="TrashIcon" data-test="discard" @click="discard">{{ text.discard }}</i-button>
    </div>
  </i-modal>
</template>
