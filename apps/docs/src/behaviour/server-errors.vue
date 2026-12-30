<script setup lang="ts">
import { IForm, IFormItem, IInput, IModal } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// The page sends the values and gives the errors of the answer to the form, which knows nothing of the request. `?summary` lists them at the
// top; `?open` leaves the fields enabled while the request runs, so that somebody can type on. `?modal` puts the form in a modal, which removes it
// at the close with `&destroy`. `?index` keys the rows by their index. `Open record 2` writes another record into the same model, as an edit dialog
// does: `&id` gives the records an id, `&reset` resets the form first.
const query = new URLSearchParams(location.search)
const model = reactive({ ...(query.has('id') && { id: 1 }), title: 'Dune', rows: [{ id: 1, city: 'Hue' }, { id: 2, city: 'Atlantis' }] })
const form = ref<InstanceType<typeof IForm>>()
const saving = ref(false)
const shown = ref(false)
const other = ref('')
const saved = ref(0)

function openSecond() {
  if (query.has('reset')) form.value?.resetFields()
  Object.assign(model, { ...(query.has('id') && { id: 2 }), title: 'Dune', rows: [{ id: 3, city: 'Hue' }] })
  shown.value = true
}

async function save(values: Record<string, unknown>) {
  saving.value = true
  other.value = ''
  try {
    const answer = await fetch('/behaviour-sent', { method: 'POST', body: JSON.stringify(values) })
    if (answer.status !== 422) return void saved.value++
    const { errors } = await answer.json()
    // A modal that was closed can have no form any more.
    if (!form.value) return void (other.value = 'Not saved')
    const { unknown, stale } = form.value.setFieldErrors(errors, values)
    other.value = [...Object.values(unknown).flat(), ...Object.keys(stale).map((name) => `(stale ${name})`)].join(' ')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <button v-if="query.has('modal')" type="button" @click="shown = true">Open</button>
  <button v-if="query.has('modal')" type="button" @click="openSecond">Record 2</button>
  <component :is="query.has('modal') ? IModal : 'div'" v-bind="query.has('modal') ? { modelValue: shown, 'onUpdate:modelValue': (on: boolean) => (shown = on), title: 'Book', footer: null, destroyOnClose: query.has('destroy') } : {}">
    <IForm ref="form" :model="model" name="book" layout="vertical" :disabled="saving && !query.has('open')" :error-summary="query.has('summary')" @finish="save">
      <IFormItem label="Title" name="title" :rules="[{ required: true }]"><IInput v-model="model.title" /></IFormItem>
      <IFormItem v-for="(row, i) in model.rows" :key="query.has('index') ? i : row.id" :label="`City ${row.id}`" :name="['rows', i, 'city']"><IInput v-model="row.city" /></IFormItem>
      <button type="button" @click="model.rows.shift()">Remove first row</button>
      <button type="button" @click="model.rows.reverse()">Turn the rows round</button>
      <button type="button" @click="form!.resetFields()">Reset</button>
      <button type="submit">Save</button>
    </IForm>
  </component>
  <p role="alert" data-testid="other">{{ other }}</p>
  <p>Saved: <span data-testid="saved">{{ saved }}</span></p>
</template>
