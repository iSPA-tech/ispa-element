<script setup lang="ts">
import { IButton, IPopconfirm } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const deleted = ref(false)
// OK is busy until the promise settles; a rejection keeps the question open.
const remove = async () => {
  deleted.value = true
}
</script>

<template>
  <IPopconfirm title="Delete this tag?" ok-text="Delete" ok-type="danger" @confirm="remove">
    <IButton danger>{{ deleted ? 'Deleted' : 'Delete' }}</IButton>
  </IPopconfirm>
</template>
