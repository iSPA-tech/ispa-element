<script setup lang="ts">
import { IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// The page sends the values and gives the errors of the answer to the form, which knows nothing of the request. `?summary` lists them at the
// top; `?open` leaves the fields enabled while the request runs, so that somebody can type on.
const query = new URLSearchParams(location.search)
const model = reactive({ title: 'Dune', rows: [{ id: 1, city: 'Hue' }, { id: 2, city: 'Atlantis' }] })
const form = ref<InstanceType<typeof IForm>>()
const saving = ref(false)
const other = ref('')
const saved = ref(0)

async function save(values: Record<string, unknown>) {
  saving.value = true
  other.value = ''
  try {
    const answer = await fetch('/behaviour-sent', { method: 'POST', body: JSON.stringify(values) })
    if (answer.status !== 422) return void saved.value++
    const { unknown, stale } = form.value!.setFieldErrors((await answer.json()).errors, values)
    other.value = [...Object.values(unknown).flat(), ...Object.keys(stale).map((name) => `(stale ${name})`)].join(' ')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <IForm ref="form" :model="model" name="book" layout="vertical" :disabled="saving && !query.has('open')" :error-summary="query.has('summary')" @finish="save">
    <IFormItem label="Title" name="title" :rules="[{ required: true }]"><IInput v-model="model.title" /></IFormItem>
    <IFormItem v-for="(row, i) in model.rows" :key="row.id" :label="`City ${row.id}`" :name="['rows', i, 'city']"><IInput v-model="row.city" /></IFormItem>
    <button type="button" @click="model.rows.shift()">Remove first row</button>
    <button type="submit">Save</button>
  </IForm>
  <p role="alert" data-testid="other">{{ other }}</p>
  <p>Saved: <span data-testid="saved">{{ saved }}</span></p>
</template>
