<script setup lang="ts">
// Email and password. One request per press, one message for a wrong pair, the password kept out of the address and logs.
import { IAlert, IButton, ICheckbox, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { nextTick, reactive, ref } from 'vue'

type Credentials = { email: string; password: string; remember: boolean }

const props = defineProps<{ login: (credentials: Credentials) => Promise<unknown> }>()
const emit = defineEmits<{ success: [] }>()

const model = reactive<Credentials>({ email: '', password: '', remember: false })
const rules = {
  email: [{ required: true, type: 'email' as const, message: 'Enter your email address.' }],
  password: [{ required: true, message: 'Enter your password.' }],
}
const error = ref('')
const busy = ref(false)
const signedIn = ref(false)
const box = ref<HTMLElement>()

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await props.login({ ...model })
    signedIn.value = true
    emit('success')
  } catch {
    // The same words for an unknown email and a wrong password.
    error.value = 'The email or password is wrong.'
    model.password = ''
    await nextTick()
    box.value?.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')?.focus()
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div ref="box" class="mx-auto w-full max-w-sm">
    <h1 class="mb-4 text-xl font-semibold">Sign in</h1>
    <IForm :model="model" :rules="rules" layout="vertical" @finish="submit">
      <IAlert v-if="error" variant="danger" :message="error" class="mb-4" />
      <IFormItem label="Email" name="email"><IInput v-model="model.email" type="email" autocomplete="username" /></IFormItem>
      <IFormItem label="Password" name="password"><IInput v-model="model.password" type="password" autocomplete="current-password" /></IFormItem>
      <IFormItem name="remember"><ICheckbox v-model="model.remember">Keep me signed in</ICheckbox></IFormItem>
      <IButton native-type="submit" variant="primary" block :loading="busy">Sign in</IButton>
      <p role="status" class="mt-2 text-sm text-success-ink">{{ signedIn ? 'Signed in.' : '' }}</p>
    </IForm>
  </div>
</template>
