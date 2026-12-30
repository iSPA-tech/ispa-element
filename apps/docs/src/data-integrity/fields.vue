<script setup lang="ts">
import { IDatePicker, IForm, IFormItem, IInput, IRangePicker, ITimePicker } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { modelIs, send } from './record.ts'

// One of each picker with an old value. The buttons stand over the fields, or an open panel would cover them.
const model = reactive({ title: 'Loan', due: '2026-01-15', period: ['2026-01-10 08:00', '2026-01-20 17:00'], at: '09:00' })
modelIs(() => model)
</script>

<template>
  <IForm :model="model" layout="vertical" aria-label="Loan" @finish="send">
    <p><button type="submit">Save</button></p>
    <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
    <IFormItem label="Due" name="due"><IDatePicker v-model="model.due" format="DD/MM/YYYY" value-format="YYYY-MM-DD" aria-label="Due" /></IFormItem>
    <IFormItem label="Period" name="period">
      <IRangePicker v-model="model.period" :show-time="{ format: 'HH:mm' }" format="DD/MM/YYYY HH:mm" value-format="YYYY-MM-DD HH:mm" />
    </IFormItem>
    <IFormItem label="At" name="at"><ITimePicker v-model="model.at" format="HH:mm" value-format="HH:mm" aria-label="At" /></IFormItem>
  </IForm>
</template>
