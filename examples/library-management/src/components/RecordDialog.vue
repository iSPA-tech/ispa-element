<!--
  Add or edit one record in a dialog: loads it, checks it, saves it once, shows what the server refuses at its field,
  and asks before typed values are thrown away. The fields are the slot.
-->
<script setup lang="ts" generic="Input extends object, Saved">
import { IAlert, IButton, IForm, IModal, IResult, ISkeleton, type ValidateErrorInfo } from '@ispa-tech/element-vue'
import { computed, nextTick, ref } from 'vue'
import { clearMessage } from '../notify'
import { showRefusal } from '../server-errors'
import { useUnsaved } from '../use-unsaved'

const props = defineProps<{
  title: string
  /** What the record is called, such as `book`. Also the name of the form. */
  noun: string
  /** Reactive, and owned by the caller. */
  model: Partial<Input>
  rules: Record<string, object[]>
  /** The stored values, or `null` when the record is gone. */
  load: () => Promise<Partial<Input> | null>
  save: (values: Input) => Promise<Saved>
}>()
const emit = defineEmits<{ saved: [record: Saved]; close: [] }>()

const model = props.model
const initial = ref(JSON.stringify(model))
const dirty = computed(() => JSON.stringify(model) !== initial.value)
const state = ref<'loading' | 'failed' | 'missing' | 'ready'>('loading')
const saving = ref(false)
const saveError = ref('')
const root = ref<HTMLElement>()
const form = ref<InstanceType<typeof IForm>>()
let sending = false

const { mayLeave } = useUnsaved({ dirty: () => dirty.value, busy: () => sending, close: () => emit('close') })
async function close() {
  if (!sending && (await mayLeave())) emit('close')
}

async function load() {
  state.value = 'loading'
  try {
    const stored = await props.load()
    if (!stored) return void (state.value = 'missing')
    Object.assign(model, stored)
    initial.value = JSON.stringify(model)
    state.value = 'ready'
    await nextTick()
    root.value?.querySelector('input')?.focus()
  } catch {
    state.value = 'failed'
  }
}
void load()

async function onFinish(values: Record<string, unknown>) {
  if (sending) return
  sending = saving.value = true
  saveError.value = ''
  clearMessage()
  try {
    const record = await props.save(values as Input)
    initial.value = JSON.stringify(model)
    emit('saved', record)
  } catch (error) {
    saveError.value = showRefusal(form.value, error, values)
  } finally {
    sending = saving.value = false
  }
}
function onFinishFailed(info: ValidateErrorInfo) {
  if (info.outOfDate) saveError.value = 'The values changed while they were checked. Press Save again.'
}
</script>

<template>
  <i-modal :model-value="true" :title="title" :width="640" :footer="null" :closable="!saving" @cancel="close">
    <div ref="root">
      <i-skeleton v-if="state === 'loading'" :rows="6" />
      <i-result v-else-if="state !== 'ready'" status="error" :title="state === 'missing' ? `This ${noun} no longer exists` : `The ${noun} did not load`">
        <template #extra>
          <i-button @click="emit('close')">Close</i-button>
          <i-button v-if="state === 'failed'" variant="primary" @click="load">Retry</i-button>
        </template>
      </i-result>
      <i-form v-else ref="form" :name="noun" :model="(model as Record<string, unknown>)" :rules="rules" layout="vertical" @finish="onFinish" @finish-failed="onFinishFailed">
        <i-alert v-if="saveError" variant="danger" :message="saveError" class="mb-4" />
        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2"><slot /></div>
        <div class="flex flex-wrap justify-end gap-2">
          <i-button :disabled="saving" @click="close">Cancel</i-button>
          <i-button native-type="submit" variant="primary" :loading="saving">Save {{ noun }}</i-button>
        </div>
      </i-form>
    </div>
  </i-modal>
</template>
