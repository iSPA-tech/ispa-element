<script setup lang="ts">
import { ref } from 'vue'
import { confirm } from '@ispa-tech/element-vue'

const log = ref('Nothing yet')

// The person must type the name of the site before OK works.
function remove() {
  confirm({
    title: 'Delete the site my-site?',
    content: 'Its pages and files are removed for good. This cannot be undone.',
    okText: 'Delete site',
    cancelText: 'Keep it',
    okType: 'danger',
    confirmText: 'my-site',
    onOk: () => {
      log.value = 'Deleted'
    },
    onCancel: () => {
      log.value = 'Kept'
    },
  })
}
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="max-w-prose text-sm text-ink-muted">
      For an action that cannot be undone, the dialog asks for a text first. OK stays disabled until the text matches, and Enter in the field does nothing before that.
    </p>
    <i-button variant="danger" @click="remove">Delete the site</i-button>
    <p class="text-sm text-ink-muted" data-testid="log">Last answer: {{ log }}</p>
  </div>
</template>
