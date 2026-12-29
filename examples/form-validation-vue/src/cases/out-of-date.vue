<!-- `outOfDate: true` says that a check has no result, not that a value is wrong. It comes from two places: `finishFailed`, when a submit gave up, and a `validate()` that a newer one replaced. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IAlert, IButton, ICheckbox, IForm, IFormItem, IInput, type ValidateErrorInfo } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

const model = reactive({ title: '' })
const form = ref<InstanceType<typeof IForm>>()
const unstable = ref(false)
const saving = ref(false)
const notice = ref('')
const saved = ref('')
const checks = ref<string[]>([])

const rules: Record<string, FormRule[]> = {
  title: [
    { required: true },
    {
      validator: () => {
        // A mistake on purpose: a rule that writes another value each time. The form starts again each time, and gives up after
        // 10 more rounds, which takes some seconds. A rule may write a value once, when it differs (`model.title = value.trim()`).
        if (unstable.value) model.title = model.title.endsWith('.') ? model.title.slice(0, -1) : `${model.title}.`
        return true
      },
    },
  ],
}

function start() {
  saving.value = true
  notice.value = saved.value = ''
}
function finish(values: Record<string, unknown>) {
  saving.value = false
  saved.value = JSON.stringify(values)
}
function finishFailed(info: ValidateErrorInfo) {
  saving.value = false
  // Without this the person sees nothing: no field has a message, and the focus does not move.
  if (info.outOfDate) notice.value = 'The form was changing while it was checked. Please save again.'
}

// What a promise rejects with is `unknown` as well.
const isFailure = (error: unknown): error is ValidateErrorInfo => typeof error === 'object' && error !== null && 'errorFields' in error && 'outOfDate' in error

async function check(): Promise<string> {
  try {
    await form.value?.validate()
    return 'valid'
  } catch (error) {
    if (!isFailure(error)) throw error
    return error.outOfDate ? 'replaced by a newer check: say nothing' : 'refused'
  }
}
async function checkTwice() {
  checks.value = await Promise.all([check(), check()])
}
</script>

<template>
  <i-form ref="form" name="stale" :model="model" :rules="rules" layout="vertical" @submit="start" @finish="finish" @finish-failed="finishFailed">
    <i-alert v-if="notice" variant="warning" :message="notice" class="mb-4" />
    <i-form-item label="Title" name="title"><i-input v-model="model.title" /></i-form-item>
    <i-checkbox v-model="unstable" class="mb-6">Use the rule that never settles</i-checkbox>
    <div class="flex gap-2">
      <i-button native-type="submit" variant="primary" :loading="saving">Save</i-button>
      <i-button @click="checkTwice">Check twice</i-button>
    </div>
  </i-form>
  <ol v-if="checks.length" class="mt-4 list-decimal ps-5 text-sm" data-testid="checks"><li v-for="(one, index) in checks" :key="index">{{ one }}</li></ol>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
