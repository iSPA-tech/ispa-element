<script setup lang="ts">
// A page with a form that asks before its changes are lost. It does not depend on a router: see the notes of the pattern.
import { IAlert, IButton, IInput, IModal, ITextarea } from '@ispa-tech/element-vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

type Values = { name: string; about: string }

const props = defineProps<{
  initial: Values
  save: (values: Values) => Promise<unknown>
  leave: () => void
}>()

const values = reactive<Values>({ ...props.initial })
const savedAs = ref(JSON.stringify(values))
const dirty = computed(() => JSON.stringify(values) !== savedAs.value)
const saving = ref(false)
const state = ref<'' | 'saved' | 'failed'>('')
const asking = ref(false)
let answer: ((leave: boolean) => void) | undefined

/** True when the page may be left: at once when nothing changed, else after the person said so. */
function confirmLeave(): Promise<boolean> {
  if (!dirty.value) return Promise.resolve(true)
  answer?.(false)
  asking.value = true
  return new Promise((resolve) => (answer = resolve))
}
function decide(leave: boolean) {
  asking.value = false
  answer?.(leave)
  answer = undefined
}

async function back() {
  if (await confirmLeave()) props.leave()
}

async function submit() {
  if (saving.value) return
  saving.value = true
  state.value = ''
  const sent = { ...values }
  try {
    await props.save(sent)
    // What was typed while the save ran stays unsaved.
    savedAs.value = JSON.stringify(sent)
    state.value = 'saved'
  } catch {
    state.value = 'failed'
  } finally {
    saving.value = false
  }
}

const warnBeforeUnload = (event: BeforeUnloadEvent) => {
  if (dirty.value) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warnBeforeUnload))
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warnBeforeUnload)
  decide(false)
})
defineExpose({ confirmLeave })
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="text-lg font-semibold">Profile</h1>
      <IButton @click="back">Back to list</IButton>
    </div>
    <form class="flex flex-col gap-3" @submit.prevent="submit">
      <IAlert v-if="state === 'failed'" variant="danger" message="Saving failed. Your changes are still here." />
      <label class="flex flex-col gap-1 text-sm">
        Name
        <IInput v-model="values.name" />
      </label>
      <label class="flex flex-col gap-1 text-sm">
        About
        <ITextarea v-model="values.about" :rows="3" />
      </label>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p role="status" class="text-sm text-ink-muted">{{ dirty ? 'Unsaved changes' : state === 'saved' ? 'Saved.' : 'No changes' }}</p>
        <IButton native-type="submit" variant="primary" :loading="saving">Save</IButton>
      </div>
    </form>

    <IModal :model-value="asking" title="Leave without saving?" :width="420" :footer="null" @cancel="decide(false)">
      <p>What you typed has not been saved.</p>
      <div class="mt-4 flex justify-end gap-2">
        <IButton @click="decide(false)">Keep editing</IButton>
        <IButton danger @click="decide(true)">Leave</IButton>
      </div>
    </IModal>
  </section>
</template>
