<script setup lang="ts">
// A form in three steps over one model. Each step is checked on its own and nothing is lost by going back.
import { IAlert, IButton, IForm, IFormItem, IInput, IRadioGroup, ISteps } from '@ispa-tech/element-vue'
import { computed, nextTick, reactive, ref } from 'vue'

type Values = { name: string; email: string; team: string; plan: string }

const props = defineProps<{ submit: (values: Values) => Promise<unknown> }>()

const titles = ['Account', 'Team', 'Review']
const plans = [
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
]
const values = reactive<Values>({ name: '', email: '', team: '', plan: '' })
const step = ref(0)
const sending = ref(false)
const failed = ref(false)
const done = ref(false)
const heading = ref<HTMLElement>()
const body = ref<HTMLElement>()
const rules = {
  name: [{ required: true, whitespace: true, message: 'Enter your name.' }],
  email: [{ required: true, type: 'email' as const, message: 'Enter an email address.' }],
  team: [{ required: true, whitespace: true, message: 'Enter a team name.' }],
  plan: [{ required: true, message: 'Choose a plan.' }],
}
const summary = computed(() => [
  ['Name', values.name],
  ['Email', values.email],
  ['Team', values.team],
  ['Plan', plans.find((p) => p.value === values.plan)?.label ?? ''],
])

async function go(next: number) {
  step.value = next
  failed.value = false
  await nextTick()
  heading.value?.focus()
}

/** The form marks the wrong fields; the focus goes to the first of them. */
async function refused() {
  await nextTick()
  body.value?.querySelector<HTMLElement>('[aria-invalid="true"], input[type="radio"]')?.focus()
}

async function create() {
  if (sending.value) return
  sending.value = true
  failed.value = false
  try {
    await props.submit({ ...values })
    done.value = true
    await nextTick()
    heading.value?.focus()
  } catch {
    failed.value = true
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 class="text-lg font-semibold">Create a team</h1>
    <p v-if="done" ref="heading" tabindex="-1" role="status" class="rounded-md text-sm">The team {{ values.team }} was created.</p>
    <template v-else>
      <ISteps :current="step" size="small" :items="titles.map((title) => ({ title }))" />
      <h2 ref="heading" tabindex="-1" class="rounded-md font-semibold">Step {{ step + 1 }} of {{ titles.length }}: {{ titles[step] }}</h2>
      <div ref="body">
        <IForm v-if="step === 0" key="account" :model="values" :rules="rules" layout="vertical" @finish="go(1)" @finish-failed="refused">
          <IFormItem label="Name" name="name"><IInput v-model="values.name" autocomplete="name" /></IFormItem>
          <IFormItem label="Email" name="email"><IInput v-model="values.email" type="email" autocomplete="email" /></IFormItem>
          <div class="flex justify-end"><IButton native-type="submit" variant="primary">Next</IButton></div>
        </IForm>
        <IForm v-else-if="step === 1" key="team" :model="values" :rules="rules" layout="vertical" @finish="go(2)" @finish-failed="refused">
          <IFormItem label="Team name" name="team"><IInput v-model="values.team" /></IFormItem>
          <IFormItem label="Plan" name="plan"><IRadioGroup v-model="values.plan" :options="plans" /></IFormItem>
          <div class="flex justify-between gap-2">
            <IButton @click="go(0)">Back</IButton>
            <IButton native-type="submit" variant="primary">Next</IButton>
          </div>
        </IForm>
        <form v-else class="flex flex-col gap-3" @submit.prevent="create">
          <IAlert v-if="failed" variant="danger" message="The team was not created. Your answers are still here." />
          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <template v-for="[term, value] in summary" :key="term">
              <dt class="text-ink-muted">{{ term }}</dt>
              <dd class="min-w-0 wrap-break-word">{{ value }}</dd>
            </template>
          </dl>
          <div class="flex justify-between gap-2">
            <IButton :disabled="sending" @click="go(1)">Back</IButton>
            <IButton native-type="submit" variant="primary" :loading="sending">Create team</IButton>
          </div>
        </form>
      </div>
    </template>
  </section>
</template>
