<script setup lang="ts">
import { reactive } from 'vue'

const model = reactive({ a: 'Paris', b: '', c: '', d: 'Checking' })
</script>

<template>
  <div class="max-w-xl p-6">
    <h2 class="mb-4 text-sm font-semibold">Item states</h2>
    <i-form :model="model" layout="vertical">
      <i-form-item label="Success" name="a" validate-status="success"><i-input v-model="model.a" /></i-form-item>
      <i-form-item label="Warning" name="b" validate-status="warning" help="This name is close to another parish."><i-input v-model="model.b" /></i-form-item>
      <i-form-item label="Error" name="c" required validate-status="error" help="Enter the city"><i-input v-model="model.c" /></i-form-item>
      <i-form-item label="With extra" name="d" extra="Shown under the field."><i-input v-model="model.d" /></i-form-item>
    </i-form>
  </div>
</template>
