<script setup lang="ts">
import { ITextarea } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const note = ref('Call first')
</script>

<template>
  <ITextarea v-model="note" aria-label="Note" :auto-size="{ minRows: 2, maxRows: 5 }" />
</template>
