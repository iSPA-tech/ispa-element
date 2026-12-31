<script setup lang="ts">
// Profile, preferences, theme and password change: each part has its own form, its own button and its own result.
import { applyTheme, IAlert, IButton, ICheckbox, IForm, IFormItem, IInput, IRadioGroup, ISelect, ISkeleton, readTheme, type ThemeChoice } from '@ispa-tech/element-vue'
import { onMounted, reactive, ref } from 'vue'

type Profile = { name: string; email: string }
type Preferences = { language: string; digest: boolean }
type Password = { current_password: string; password: string; password_confirmation: string }
/** The body of a Laravel 422 answer. */
type Invalid = { errors?: Record<string, string[]> }
type Part = 'profile' | 'preferences' | 'password'

const props = defineProps<{
  load: () => Promise<Profile & Preferences>
  saveProfile: (values: Profile) => Promise<unknown>
  savePreferences: (values: Preferences) => Promise<unknown>
  changePassword: (values: Password) => Promise<unknown>
}>()

const languages = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
]
const themes = [
  { value: 'system', label: 'Same as device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

const profile = reactive<Profile>({ name: '', email: '' })
const preferences = reactive<Preferences>({ language: 'en', digest: false })
const password = reactive<Password>({ current_password: '', password: '', password_confirmation: '' })
const theme = ref<ThemeChoice>('system')
const loaded = ref(false)
const failed = ref(false)
const busy = reactive<Record<Part, boolean>>({ profile: false, preferences: false, password: false })
const said = reactive<Record<Part, string>>({ profile: '', preferences: '', password: '' })
const problem = reactive<Record<Part, string>>({ profile: '', preferences: '', password: '' })
const profileForm = ref<InstanceType<typeof IForm>>()
const passwordForm = ref<InstanceType<typeof IForm>>()
const forms = { profile: profileForm, password: passwordForm }

const profileRules = {
  name: [{ required: true, message: 'Enter your name.' }],
  email: [{ required: true, type: 'email' as const, message: 'Enter your email address.' }],
}
const passwordRules = {
  current_password: [{ required: true, message: 'Enter your current password.' }],
  password: [{ required: true, min: 8, message: 'Use at least 8 characters.' }],
  password_confirmation: [
    { required: true, message: 'Enter the new password again.' },
    { validator: (_: unknown, value: unknown) => (!value || value === password.password ? Promise.resolve() : Promise.reject(new Error('The two passwords differ.'))) },
  ],
}

async function reload() {
  failed.value = false
  try {
    const { name, email, language, digest } = await props.load()
    Object.assign(profile, { name, email })
    Object.assign(preferences, { language, digest })
    loaded.value = true
  } catch {
    failed.value = true
  }
}
onMounted(() => {
  theme.value = readTheme()
  void reload()
})

/** The theme belongs to the device, so it changes at once and is not part of a save. */
function choose(value: unknown) {
  theme.value = value as ThemeChoice
  applyTheme(theme.value)
}

/** `values` is the object of `finish`: the form knows by it which submit is answered. */
async function send(part: Part, save: () => Promise<unknown>, done: string, values?: Record<string, unknown>) {
  if (busy[part]) return false
  busy[part] = true
  said[part] = problem[part] = ''
  try {
    await save()
    said[part] = done
    return true
  } catch (error) {
    const errors = (error as Invalid | undefined)?.errors
    if (!errors || part === 'preferences') problem[part] = 'Saving failed. Try again.'
    else {
      const result = forms[part].value?.setFieldErrors(errors, values!)
      problem[part] = ['Check the marked fields.', ...Object.values(result?.unknown ?? {}).flat()].join(' ')
    }
    return false
  } finally {
    busy[part] = false
  }
}
async function savePassword(values: Record<string, unknown>) {
  const changed = await send('password', () => props.changePassword({ ...password }), 'Password changed.', values)
  // Not kept on the screen longer than needed.
  if (changed) passwordForm.value?.resetFields()
}
</script>

<template>
  <div class="flex max-w-lg flex-col divide-y divide-border">
    <IAlert v-if="failed" variant="danger" message="Your settings did not load.">
      <template #action><IButton @click="reload">Retry</IButton></template>
    </IAlert>
    <div v-if="!loaded && !failed" role="status" aria-label="Loading"><ISkeleton :lines="6" /></div>
    <template v-if="loaded">
      <section aria-labelledby="account-profile" class="pb-6">
        <h2 id="account-profile" class="mb-3 text-lg font-semibold">Profile</h2>
        <IForm ref="profileForm" :model="profile" :rules="profileRules" layout="vertical" @finish="(values: Record<string, unknown>) => send('profile', () => saveProfile({ ...profile }), 'Profile saved.', values)">
          <IAlert v-if="problem.profile" variant="danger" :message="problem.profile" class="mb-4" />
          <IFormItem label="Name" name="name"><IInput v-model="profile.name" autocomplete="name" /></IFormItem>
          <IFormItem label="Email" name="email"><IInput v-model="profile.email" type="email" autocomplete="email" /></IFormItem>
          <div class="flex items-center gap-3">
            <IButton native-type="submit" variant="primary" :loading="busy.profile">Save profile</IButton>
            <p role="status" class="text-sm">{{ said.profile }}</p>
          </div>
        </IForm>
      </section>
      <section aria-labelledby="account-preferences" class="flex flex-col gap-3 py-6">
        <h2 id="account-preferences" class="text-lg font-semibold">Preferences</h2>
        <fieldset>
          <legend class="mb-1 text-sm">Theme on this device</legend>
          <IRadioGroup :model-value="theme" :options="themes" @update:model-value="choose" />
        </fieldset>
        <IAlert v-if="problem.preferences" variant="danger" :message="problem.preferences" />
        <form class="flex flex-col items-start gap-3" @submit.prevent="send('preferences', () => savePreferences({ ...preferences }), 'Preferences saved.')">
          <label class="flex w-full max-w-xs flex-col gap-1 text-sm">
            Language
            <ISelect v-model="preferences.language" :options="languages" />
          </label>
          <ICheckbox v-model="preferences.digest">Email me a weekly summary</ICheckbox>
          <div class="flex items-center gap-3">
            <IButton native-type="submit" :loading="busy.preferences">Save preferences</IButton>
            <p role="status" class="text-sm">{{ said.preferences }}</p>
          </div>
        </form>
      </section>
      <section aria-labelledby="account-password" class="pt-6">
        <h2 id="account-password" class="mb-3 text-lg font-semibold">Password</h2>
        <IForm ref="passwordForm" :model="password" :rules="passwordRules" layout="vertical" @finish="savePassword">
          <IAlert v-if="problem.password" variant="danger" :message="problem.password" class="mb-4" />
          <!-- A password manager files the new password under this name. -->
          <input type="text" :value="profile.email" autocomplete="username" hidden />
          <IFormItem label="Current password" name="current_password"><IInput v-model="password.current_password" type="password" autocomplete="current-password" /></IFormItem>
          <IFormItem label="New password" name="password"><IInput v-model="password.password" type="password" autocomplete="new-password" /></IFormItem>
          <IFormItem label="New password again" name="password_confirmation"><IInput v-model="password.password_confirmation" type="password" autocomplete="new-password" /></IFormItem>
          <div class="flex items-center gap-3">
            <IButton native-type="submit" :loading="busy.password">Change password</IButton>
            <p role="status" class="text-sm">{{ said.password }}</p>
          </div>
        </IForm>
      </section>
    </template>
  </div>
</template>
