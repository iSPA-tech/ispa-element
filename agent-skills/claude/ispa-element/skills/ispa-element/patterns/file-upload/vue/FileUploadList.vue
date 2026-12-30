<script setup lang="ts">
// Choose files, send them with progress, and refuse what the server would refuse before sending it.
import { IAlert, IButton, IUpload } from '@ispa-tech/element-vue'
import { computed, ref } from 'vue'

type Files = NonNullable<InstanceType<typeof IUpload>['$props']['fileList']>

const props = withDefaults(defineProps<{ action: string; maxMegabytes?: number; maxFiles?: number }>(), { maxMegabytes: 2, maxFiles: 3 })

const files = ref<Files>([])
const tooLarge = ref('')
const uploading = computed(() => files.value.some((file) => file.status === 'uploading'))
const uploaded = computed(() => files.value.filter((file) => file.status === 'done').length)

/** A convenience for the person, not a protection: the server checks the size and the type again. */
function beforeUpload(file: File) {
  tooLarge.value = ''
  if (file.size <= props.maxMegabytes * 1024 * 1024) return true
  tooLarge.value = `${file.name} is larger than ${props.maxMegabytes} MB and was not added.`
  // A rejected promise keeps the file out of the list.
  return Promise.reject(new Error('too large'))
}
</script>

<template>
  <section class="flex flex-col gap-3">
    <p id="upload-help" class="text-sm text-ink-muted">PNG, JPEG or PDF, up to {{ maxMegabytes }} MB each, {{ maxFiles }} files.</p>
    <IUpload
      v-model:file-list="files"
      :action="action"
      accept=".png,.jpg,.jpeg,.pdf"
      :max-count="maxFiles"
      multiple
      :before-upload="beforeUpload"
    >
      <IButton aria-describedby="upload-help">Choose files</IButton>
    </IUpload>
    <IAlert v-if="tooLarge" variant="danger" :message="tooLarge" />
    <p role="status" class="text-sm text-ink-muted">{{ uploading ? 'Uploading. Keep this page open.' : `${uploaded} uploaded` }}</p>
  </section>
</template>
