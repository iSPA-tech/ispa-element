<script setup lang="ts">
import { reactive, ref } from 'vue'

// In a form: the form is not sent while the field holds text that is no date. `finishFailed` has the reason.
const model = reactive({ due: '2026-01-15' as string | null })
const answer = ref('')
const failed = (info: { errorFields: Array<{ errors: string[] }> }) => (answer.value = `Not sent: ${info.errorFields.map((field) => field.errors[0]).join(', ')}`)

// Without a form: save only while the text of the field is the value.
const start = ref<string | null>('2026-02-01')
const startError = ref('')
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="dp-form">
      <h2 id="dp-form" class="text-sm font-semibold">In a form, with month names</h2>
      <i-form :model="model" layout="vertical" @finish="(values: { due?: string | null }) => (answer = `Sent: ${values.due}`)" @finish-failed="failed">
        <i-form-item label="Due" name="due">
          <i-date-picker v-model="model.due" value-format="YYYY-MM-DD" format="D MMM YYYY" />
        </i-form-item>
        <i-button native-type="submit" variant="primary">Send</i-button>
      </i-form>
      <p role="status" class="text-sm text-ink-muted" data-testid="answer">{{ answer }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-alone">
      <h2 id="dp-alone" class="text-sm font-semibold">Without a form</h2>
      <i-date-picker v-model="start" value-format="YYYY-MM-DD" format="DD/MM/YYYY" aria-label="Start" @text-error="startError = $event" />
      <i-button :disabled="!!startError">Save the start</i-button>
      <p class="text-sm text-ink-muted" data-testid="start-value">Start: {{ start }}</p>
    </section>
  </div>
</template>
