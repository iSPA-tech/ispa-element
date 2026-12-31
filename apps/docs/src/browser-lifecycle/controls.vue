<script setup lang="ts">
import { ICheckbox, IDatePicker, IForm, IFormItem, IInput, IInputNumber, IRadioGroup, IRate, ISelect, ISlider, ISwitch, ITextarea } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { modelIs } from '../data-integrity/record.ts'
import { FIRST, GENRES, SENT, SHELVES } from './values.ts'

// The select and the pickers of Vue cannot be rendered on a server: their panel asks for `document`.
defineProps<{ drawn: boolean }>()
const model = reactive({ ...FIRST })
modelIs(() => model)
</script>

<template>
  <IForm :model="model" layout="vertical" :action="SENT" method="post" aria-label="Book">
    <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
    <IFormItem label="Title" name="title"><IInput v-model="model.title" name="title" show-count /></IFormItem>
    <IFormItem label="Notes" name="notes"><ITextarea v-model="model.notes" name="notes" show-count /></IFormItem>
    <IFormItem label="Secret" name="secret"><IInput v-model="model.secret" name="secret" type="password" autocomplete="current-password" /></IFormItem>
    <IFormItem label="Copies" name="copies"><IInputNumber v-model="model.copies" name="copies" :max="50" autocomplete="on" /></IFormItem>
    <IFormItem name="agree"><ICheckbox v-model="model.agree" name="agree">Agree</ICheckbox></IFormItem>
    <IFormItem label="Genre" name="genre"><IRadioGroup v-model="model.genre" name="genre" :options="GENRES" /></IFormItem>
    <IFormItem label="Lent" name="lent"><ISwitch v-model="model.lent" aria-label="Lent" /></IFormItem>
    <IFormItem label="Score" name="score"><ISlider v-model="model.score" aria-label="Score" /></IFormItem>
    <IFormItem label="Rating" name="rating"><IRate v-model="model.rating" aria-label="Rating" /></IFormItem>
    <IFormItem v-if="drawn" label="Shelf" name="shelf"><ISelect v-model="model.shelf" :options="SHELVES" show-search option-filter-prop="label" aria-label="Shelf" /></IFormItem>
    <IFormItem v-if="drawn" label="Due" name="due"><IDatePicker v-model="model.due" format="DD/MM/YYYY" value-format="YYYY-MM-DD" aria-label="Due" /></IFormItem>
  </IForm>
</template>
