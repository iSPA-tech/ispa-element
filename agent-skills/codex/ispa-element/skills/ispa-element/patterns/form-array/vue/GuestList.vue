<script setup lang="ts">
// A list of rows in one form: add, remove, reorder, a rule for each row and one for the list.
import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { nextTick, reactive, ref, watch } from 'vue'

type Guest = { key: number; name: string }

const props = defineProps<{ initial: { name: string }[]; save: (values: { guests: { name: string }[] }) => Promise<unknown> }>()

let lastKey = 0
const row = (name = ''): Guest => ({ key: ++lastKey, name })
const model = reactive({ guests: props.initial.map((guest) => row(guest.name)) })

const nameRules = [{ required: true, whitespace: true, message: 'Enter the name of the guest.' }]
const listRules = [
  {
    validator: (_rule: unknown, value: unknown) => {
      const guests = value as Guest[]
      if (!guests.length) return new Error('Add at least one guest.')
      if (guests.length > 5) return new Error('A booking takes at most 5 guests.')
      const names = guests.map((guest) => guest.name.trim().toLowerCase()).filter(Boolean)
      return new Set(names).size === names.length || new Error('Each guest needs a different name.')
    },
  },
]

const form = ref<InstanceType<typeof IForm>>()
const list = ref<HTMLElement>()
const tried = ref(false)
const moved = ref('')
const result = ref('')
const saving = ref(false)

// The item of the list has no field that reports a change, so it is checked here once the person has tried to save.
watch(
  () => model.guests.map((guest) => guest.name),
  () => {
    if (tried.value) form.value?.validateFields(['guests']).catch(() => {})
  },
)

/** After the rows are drawn: the first of these that can take the focus. */
async function focus(...selectors: string[]) {
  await nextTick()
  for (const selector of selectors) {
    const target = list.value?.querySelector<HTMLElement>(selector)
    if (target) return target.focus()
  }
}
const input = (guest: Guest) => `[data-row="${guest.key}"] input`

function add() {
  const guest = row()
  model.guests.push(guest)
  void focus(input(guest))
}

function remove(index: number) {
  model.guests.splice(index, 1)
  const next = model.guests[index]
  void focus(next ? input(next) : '[data-add]')
}

function move(index: number, by: -1 | 1) {
  const [guest] = model.guests.splice(index, 1)
  model.guests.splice(index + by, 0, guest!)
  moved.value = `${guest!.name || 'The guest'} is now guest ${index + by + 1}.`
  // Moving the row takes the focus away, and at an end the same button is disabled.
  const at = `[data-row="${guest!.key}"] [data-move`
  void focus(`${at}="${by}"]:not(:disabled)`, `${at}="${-by}"]:not(:disabled)`)
}

async function submit(values: Record<string, unknown>) {
  if (saving.value) return
  saving.value = true
  result.value = ''
  try {
    await props.save({ guests: (values.guests as Guest[]).map(({ name }) => ({ name })) })
    result.value = 'Saved.'
  } catch {
    result.value = 'Saving failed. The list is unchanged.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <IForm ref="form" :model="model" layout="vertical" @submit="tried = true" @finish="submit">
    <div ref="list">
      <ol>
        <li v-for="(guest, index) in model.guests" :key="guest.key" :data-row="guest.key" class="flex flex-wrap items-start gap-x-2">
          <IFormItem class="min-w-0 grow basis-48" :label="`Guest ${index + 1}`" :name="['guests', index, 'name']" :rules="nameRules">
            <IInput v-model="guest.name" />
          </IFormItem>
          <div class="mb-6 flex gap-1 sm:mt-7.5">
            <IButton data-move="-1" :aria-label="`Move guest ${index + 1} up`" :disabled="index === 0" @click="move(index, -1)">Up</IButton>
            <IButton data-move="1" :aria-label="`Move guest ${index + 1} down`" :disabled="index === model.guests.length - 1" @click="move(index, 1)">Down</IButton>
            <IButton danger :aria-label="`Remove guest ${index + 1}`" @click="remove(index)">Remove</IButton>
          </div>
        </li>
      </ol>
      <IFormItem name="guests" :rules="listRules">
        <IButton data-add @click="add">Add guest</IButton>
      </IFormItem>
    </div>
    <p role="status" class="sr-only">{{ moved }}</p>
    <IButton native-type="submit" variant="primary" :loading="saving">Save</IButton>
    <p role="status" class="mt-2 text-sm">{{ result }}</p>
  </IForm>
</template>
