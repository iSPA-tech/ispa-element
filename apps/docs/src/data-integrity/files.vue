<script setup lang="ts">
import { IForm, IFormItem, IUpload } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { modelIs, send } from './record.ts'

// Each file is checked by the server before it joins the list. Another record can be opened meanwhile.
type File = { uid: string; name: string }
const model = reactive<{ record: string; files: File[] | null }>({ record: 'A', files: null })
modelIs(() => model)
const form = ref<InstanceType<typeof IForm>>()
const check = async (file: { name: string }) => {
  await fetch(`/data-integrity-search?q=${encodeURIComponent(file.name)}`)
  return false
}
const open = (record: string, files: File[] | null) => Object.assign(model, { record, files })
const save = () => send({ record: model.record, files: (model.files ?? []).map((file) => file.name) })
</script>

<template>
  <IForm ref="form" :model="model" layout="vertical" aria-label="Record" @finish="save">
    <p>
      <button type="submit">Save</button> <button type="button" @click="form!.resetFields()">Reset</button>
      <button type="button" @click="open('B', [{ uid: 'b', name: 'b.txt' }])">Open B</button> <button type="button" @click="open('C', null)">Open C</button>
    </p>
    <IFormItem label="Files" name="files"><IUpload v-model:file-list="model.files" :max-count="1" :before-upload="check"><button type="button">Choose a file</button></IUpload></IFormItem>
  </IForm>
</template>
