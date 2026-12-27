<script setup lang="ts">
import { IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// `?native=off` adds `novalidate`, so that only the rules of the form speak. Without it the browser checks `type="email"` first.
const query = new URLSearchParams(location.search)
const native = query.get('native') !== 'off'
const model = reactive({ name: '', email: '' })
const submits = ref(0)
const finished = ref(0)
const failed = ref(0)
// What a page does with a valid form: it sends the values. The test counts the requests.
const send = (values: Record<string, unknown>) => {
  finished.value++
  void fetch(`/behaviour-sent?email=${encodeURIComponent(String(values.email))}`)
}
</script>

<template>
  <IForm :model="model" layout="vertical" :novalidate="native ? undefined : ''" @submit="submits++" @finish="send" @finish-failed="failed++">
    <IFormItem label="Name" name="name" :rules="[{ required: true }]"><IInput v-model="model.name" /></IFormItem>
    <IFormItem label="Email" name="email" :rules="[{ required: true }, { type: 'email' }]"><IInput v-model="model.email" type="email" /></IFormItem>
    <IFormItem label="Phone" name="phone"><IInput /></IFormItem>
    <button type="submit">Save</button>
  </IForm>
  <p>Submit events: <span data-testid="submits">{{ submits }}</span></p>
  <p>Finished: <span data-testid="finished">{{ finished }}</span></p>
  <p>Failed: <span data-testid="failed">{{ failed }}</span></p>
</template>
