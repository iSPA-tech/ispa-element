<!--
  What it does: Text that turns into a field when the visitor presses its pencil, and is saved with Enter or the Save button.
  How to use it: props modelValue, label, placeholder, maxlength, required, as; slots none; events update:modelValue, save, cancel.
  Footprint: fluid, height one line of the text; the field takes the same line with a taller box of at most 40px.
  Needs: none.
  Docs: https://element.ispa.io/components/editable-text
-->
<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, ref, useId, watch } from 'vue'
import { editOutcome } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IEditableText' })

const props = defineProps({
  /** The text. Works with `v-model`. */
  modelValue: { type: String, default: '' },
  /** The name of the field: it names the field and, in "Edit {label}", the pencil. */
  label: { type: String, required: true },
  /** Shown, muted, while the text is empty. */
  placeholder: { type: String, default: '' },
  /** Longest text in the field; 0 means no limit. */
  maxlength: { type: Number, default: 0 },
  /** An empty text is refused with a message. Turn off to allow saving an empty text. */
  required: { type: Boolean, default: true },
  /** The element that shows the text: `span`, `p`, `div`, `strong` or `h1` to `h6`. */
  as: { type: String, default: 'span' },
})
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  /** `done()` ends the saving state; `done('message')` keeps the field open and shows the message. */
  (e: 'save', value: string, done: (error?: string) => void): void
  (e: 'cancel'): void
}>()

const TAGS = ['span', 'p', 'div', 'strong', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
const config = useIspaConfig()
const instance = getCurrentInstance()
const text = (key: string, fallback: string) => config.t(`ispa.editable-text.${key}`, fallback)
const id = useId()

const root = ref<HTMLElement | null>(null)
const field = ref<HTMLInputElement | null>(null)
const pencil = ref<HTMLButtonElement | null>(null)
const current = ref(props.modelValue)
const state = ref<'display' | 'editing' | 'saving'>('display')
const draft = ref('')
const error = ref('')

watch(() => props.modelValue, (value) => (current.value = value))
const tag = computed(() => (TAGS.includes(props.as) ? props.as : 'span'))
const editName = computed(() => text('edit', 'Edit {label}').replace('{label}', props.label))

// The focus follows the change of state only when it was on this component (or nowhere): a visitor who tabbed away
// while a save ran is not pulled back.
function moveFocus(target: HTMLElement | null) {
  const active = document.activeElement
  if (!active || active === document.body || root.value?.contains(active)) target?.focus()
}

async function start() {
  draft.value = current.value
  error.value = ''
  state.value = 'editing'
  await nextTick()
  field.value?.focus()
  field.value?.select()
}

async function close() {
  state.value = 'display'
  error.value = ''
  await nextTick()
  moveFocus(pencil.value)
}

async function reopen(message: string) {
  error.value = message
  state.value = 'editing'
  await nextTick()
  // A visitor already typing elsewhere is not pulled back.
  moveFocus(field.value)
}

function accept(value: string) {
  current.value = value
  emit('update:modelValue', value)
}

async function commit(fromBlur = false) {
  if (state.value !== 'editing') return
  const outcome = editOutcome(draft.value, current.value, props.required)
  if (outcome.kind === 'required') {
    error.value = text('required', 'This field cannot be empty')
    if (!fromBlur) field.value?.focus()
    return
  }
  if (outcome.kind === 'unchanged') {
    state.value = 'display'
    error.value = ''
    if (!fromBlur) await nextTick().then(() => moveFocus(pencil.value))
    return
  }
  error.value = ''
  // Without a `save` listener nothing can say when the save is done, so the text is taken at once.
  if (!instance?.vnode.props?.onSave) {
    accept(outcome.value)
    state.value = 'display'
    if (!fromBlur) await nextTick().then(() => moveFocus(pencil.value))
    return
  }
  state.value = 'saving'
  let settled = false
  emit('save', outcome.value, (message?: string) => {
    if (settled || state.value !== 'saving') return
    settled = true
    if (message) {
      void reopen(message)
      return
    }
    accept(outcome.value)
    void close()
  })
}

function cancel() {
  if (state.value !== 'editing') return
  state.value = 'display'
  error.value = ''
  emit('cancel')
  void nextTick().then(() => moveFocus(pencil.value))
}

// Escape is taken only while there is an edit to cancel: otherwise the drawer or dialog around it gets the key.
function onEscape(event: KeyboardEvent) {
  if (state.value !== 'editing') return
  event.stopPropagation()
  cancel()
}
// Enter that confirms a character of an input method is not a save.
function onEnter(event: KeyboardEvent) {
  if (!event.isComposing) void commit()
}

function onFocusout(event: FocusEvent) {
  // The window lost the focus, not the field: the visitor went to copy a word.
  if (!document.hasFocus()) return
  const next = event.relatedTarget as Node | null
  if (next && root.value?.contains(next)) return
  void commit(true)
}
</script>

<template>
  <div ref="root" class="i-editable-text inline-flex max-w-full flex-col gap-1 data-[state=editing]:w-full data-[state=saving]:w-full" :data-state="state" :aria-busy="state === 'saving' ? 'true' : undefined" @keydown.esc="onEscape">
    <div v-if="state === 'display'" class="inline-flex max-w-full items-center gap-1">
      <component :is="tag" class="min-w-0 break-words data-[empty=true]:text-ink-muted" :data-empty="current === ''" data-part="text">{{ current || placeholder }}</component>
      <button
        ref="pencil"
        type="button"
        class="grid size-9 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        :aria-label="editName"
        data-part="edit"
        @click="start"
      >
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M2.695 14.763l-1.262 3.154a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z" /></svg>
      </button>
    </div>
    <div v-else class="flex w-full items-center gap-1">
      <input
        ref="field"
        v-model="draft"
        type="text"
        class="h-9 w-0 min-w-0 flex-1 rounded-md bg-surface px-2 text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-focus read-only:bg-surface-sunken aria-invalid:inset-ring-danger"
        :aria-label="label"
        :placeholder="placeholder || undefined"
        :maxlength="maxlength > 0 ? maxlength : undefined"
        :readonly="state === 'saving'"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? `${id}-error` : undefined"
        data-part="input"
        @keydown.enter.prevent="onEnter"
        @focusout="onFocusout"
      />
      <button
        type="button"
        class="grid size-9 shrink-0 place-items-center rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-default aria-disabled:hover:bg-primary"
        :aria-label="text('save', 'Save')"
        :aria-disabled="state === 'saving' ? 'true' : undefined"
        data-part="save"
        @mousedown.prevent
        @click="commit()"
      >
        <svg v-if="state === 'saving'" class="size-4 animate-spin motion-reduce:animate-none" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-opacity=".25" stroke-width="2" /><path d="M17 10a7 7 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        <svg v-else class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
      </button>
      <button
        type="button"
        class="grid size-9 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-default aria-disabled:opacity-60"
        :aria-label="text('cancel', 'Cancel')"
        :aria-disabled="state === 'saving' ? 'true' : undefined"
        data-part="cancel"
        @mousedown.prevent
        @click="cancel"
      >
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg>
      </button>
    </div>
    <p v-if="error && state === 'editing'" :id="`${id}-error`" class="text-sm text-danger-ink" role="alert" data-part="error">{{ error }}</p>
    <span v-if="state === 'saving'" class="sr-only" role="status" data-part="saving">{{ text('saving', 'Saving…') }}</span>
  </div>
</template>
