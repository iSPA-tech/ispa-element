<script setup lang="ts">
// A date and a date range with rules. Typed text that is refused is never sent: from the release after 2026.12.23.
import { IAlert, IButton, IDatePicker, IForm, IFormItem, IRangePicker } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

type Values = { delivery: string | null; stay: [string, string] | null }
type Failed = { errorFields: { name: (string | number)[]; errors: string[] }[]; outOfDate?: boolean }

const props = defineProps<{ initial?: Values; save: (values: Values) => Promise<unknown> }>()

const model = reactive<Values>({ delivery: props.initial?.delivery ?? null, stay: props.initial?.stay ?? null })
const labels: Record<string, string> = { delivery: 'Delivery day', stay: 'Stay' }

const two = (number: number) => String(number).padStart(2, '0')
/** A local day as `YYYY-MM-DD`: texts of this form compare as days do. */
const day = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
// The picker gives a dayjs value when dayjs is installed, else a Date.
const past = (current: Date | { toDate: () => Date }) => day(current instanceof Date ? current : current.toDate()) < day(new Date())

const rules = {
  delivery: [
    { required: true, message: 'Choose a delivery day.' },
    { validator: (_rule: unknown, value: unknown) => !value || String(value) >= day(new Date()) || new Error('The delivery day is in the past.') },
  ],
  stay: [
    { required: true, type: 'array' as const, message: 'Choose the first and the last day.' },
    {
      validator: (_rule: unknown, value: unknown) => {
        if (!value) return true
        const [first, last] = value as [string, string]
        if (first < day(new Date())) return new Error('The stay starts in the past.')
        return last > first || new Error('The last day must be after the first.')
      },
    },
  ],
}

const problems = ref<string[]>([])
const sent = ref('')
const failed = ref(false)
const saving = ref(false)

/** Refused text is here too, with the reason of the picker: the rules are not asked about the value before it. */
function refuse({ errorFields, outOfDate }: Failed) {
  sent.value = ''
  failed.value = false
  problems.value = outOfDate
    ? ['The form changed while it was checked. Save again.']
    : errorFields.map(({ name, errors }) => `${labels[name.join('.')]}: ${errors[0]}`)
}

async function submit(values: Record<string, unknown>) {
  if (saving.value) return
  const { delivery, stay } = values as Values
  saving.value = true
  problems.value = []
  failed.value = false
  sent.value = ''
  try {
    await props.save({ delivery, stay })
    sent.value = `Saved: delivery ${delivery}, stay ${stay![0]} to ${stay![1]}.`
  } catch {
    failed.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <IForm :model="model" :rules="rules" layout="vertical" @finish="submit" @finish-failed="refuse">
    <IAlert v-if="problems.length" variant="danger" :message="`Nothing was sent. ${problems.join(' ')}`" class="mb-4" />
    <IAlert v-if="failed" variant="danger" message="Saving failed. The dates are still here." class="mb-4" />
    <IFormItem label="Delivery day" name="delivery">
      <IDatePicker v-model="model.delivery" value-format="YYYY-MM-DD" placeholder="YYYY-MM-DD" :disabled-date="past" class="w-full" />
    </IFormItem>
    <IFormItem label="Stay" name="stay">
      <IRangePicker v-model="model.stay" value-format="YYYY-MM-DD" :placeholder="['First day', 'Last day']" :disabled-date="past" class="w-full" />
    </IFormItem>
    <IButton native-type="submit" variant="primary" :loading="saving">Save</IButton>
    <p role="status" class="mt-2 text-sm">{{ sent }}</p>
  </IForm>
</template>
