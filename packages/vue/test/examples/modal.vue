<script setup lang="ts">
import { IModal } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const open = ref(true)
</script>

<template>
  <IModal v-model="open" title="Rename the tag" ok-text="Save" @ok="open = false">
    <p>The new name is shown at once.</p>
  </IModal>
</template>
