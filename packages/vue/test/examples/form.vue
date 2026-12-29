<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive } from 'vue'

const model = reactive({ name: '' })
</script>

<template>
  <IForm :model="model">
    <IFormItem label="Name" name="name" :rules="[{ required: true, message: 'Enter a name' }]">
      <IInput v-model="model.name" />
    </IFormItem>
    <IButton native-type="submit" variant="primary">Save</IButton>
  </IForm>
</template>
