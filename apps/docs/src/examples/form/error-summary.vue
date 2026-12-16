<script setup lang="ts">
import { reactive, ref } from 'vue'

const model = reactive({ title: '', email: '', slug: '' })
const rules = {
  title: [{ required: true, message: 'Enter a title' }],
  email: [{ type: 'email', message: 'This is not an email address' }],
  slug: [{ required: true, message: 'Enter a web address' }],
}
const result = ref('Nothing submitted')
</script>

<template>
  <div class="max-w-xl space-y-4 p-6">
    <p class="text-sm text-ink-muted">Save with the fields empty: a box lists each field to fix. A link shows the field, even in a closed section.</p>
    <i-form
      :model="model"
      :rules="rules"
      layout="vertical"
      name="post"
      error-summary
      @finish="result = 'Saved'"
    >
      <i-form-item label="Title" name="title"><i-input v-model="model.title" data-testid="title" /></i-form-item>
      <i-form-item label="Email" name="email"><i-input v-model="model.email" data-testid="email" /></i-form-item>
      <i-collapse class="mb-6">
        <i-collapse-panel key="more" header="More options" force-render>
          <i-form-item label="Web address" name="slug"><i-input v-model="model.slug" data-testid="slug" /></i-form-item>
        </i-collapse-panel>
      </i-collapse>
      <i-button native-type="submit" variant="primary" size="base" data-testid="save">Save</i-button>
    </i-form>
    <p class="text-sm text-ink-muted" data-testid="result">{{ result }}</p>
  </div>
</template>
