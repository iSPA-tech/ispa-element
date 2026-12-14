<script setup lang="ts">
import { reactive, ref } from 'vue'

const model = reactive({ name: '', email: '', address: { city: '' }, note: '' })
const rules = {
  name: [{ required: true, message: 'Enter the parish name' }],
  email: [{ type: 'email', message: 'This is not an email address', trigger: 'blur' }],
}
const result = ref('Nothing submitted')
const inline = reactive({ keyword: '' })
</script>

<template>
  <div class="max-w-xl space-y-8 p-6">
    <section aria-labelledby="form-vertical">
      <h2 id="form-vertical" class="mb-4 text-sm font-semibold">Vertical form with rules</h2>
      <i-form
        :model="model"
        :rules="rules"
        layout="vertical"
        @finish="(values: Record<string, unknown>) => (result = `Saved ${JSON.stringify(values)}`)"
        @finish-failed="(info: { errorFields: unknown[] }) => (result = `${info.errorFields.length} field(s) to fix`)"
      >
        <i-form-item label="Parish name" name="name"><i-input v-model="model.name" data-testid="name" /></i-form-item>
        <i-form-item label="Email" name="email" extra="Used for the weekly newsletter."><i-input v-model="model.email" data-testid="email" /></i-form-item>
        <i-form-item label="City" :name="['address', 'city']" :rules="[{ required: true, message: 'Enter the city' }]">
          <i-input v-model="model.address.city" data-testid="city" />
        </i-form-item>
        <i-form-item label="Note" name="note"><i-textarea v-model="model.note" /></i-form-item>
        <i-button native-type="submit" variant="primary" size="base" data-testid="save">Save</i-button>
      </i-form>
      <p class="mt-3 text-sm text-ink-muted" data-testid="result">{{ result }}</p>
    </section>

    <section aria-labelledby="form-horizontal">
      <h2 id="form-horizontal" class="mb-4 text-sm font-semibold">Horizontal and inline</h2>
      <i-form name="horizontal" :model="model" :label-col="{ span: 6 }" :wrapper-col="{ span: 14 }">
        <i-form-item label="Name" name="name" required><i-input v-model="model.name" /></i-form-item>
        <i-form-item :wrapper-col="{ span: 14, offset: 6 }"><i-button size="base">Cancel</i-button></i-form-item>
      </i-form>
      <i-form name="inline" :model="inline" layout="inline">
        <i-form-item label="Keyword" name="keyword"><i-input v-model="inline.keyword" /></i-form-item>
        <i-form-item><i-button size="base">Search</i-button></i-form-item>
      </i-form>
    </section>
  </div>
</template>
