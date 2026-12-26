<script setup lang="ts">
import { ref } from 'vue'
import { confirm, message } from '@ispa-tech/element-vue'

const posts = ref(3)
const log = ref('Nothing yet')
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

// onOk returns a promise: OK shows a spinner until it settles, then the dialog closes.
function remove() {
  confirm({
    title: 'Delete this post?',
    content: 'The post and its comments are removed. This cannot be undone.',
    okText: 'Delete',
    cancelText: 'Keep it',
    okType: 'danger',
    onOk: async () => {
      await wait(600)
      posts.value -= 1
      log.value = 'Deleted'
    },
    onCancel: () => {
      log.value = 'Kept'
    },
  })
}

// The promise rejects: the dialog stays open, and the page says what went wrong.
function publish() {
  confirm({
    title: 'Publish to every channel?',
    content: 'This example always fails, to show that the dialog stays open.',
    okText: 'Publish',
    onOk: async () => {
      await wait(400)
      message.error('Could not publish. Try again.', 0)
      throw new Error('offline')
    },
    onCancel: () => {
      log.value = 'Publish cancelled'
    },
  })
}
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="max-w-prose text-sm text-ink-muted">
      A confirmation is a modal dialog: the focus starts on OK (on Cancel when the action is destructive), Enter presses it, Escape cancels, and the focus returns to the button that opened it.
    </p>
    <div class="flex flex-wrap gap-2">
      <i-button variant="danger" @click="remove">Delete a post</i-button>
      <i-button @click="publish">Publish (fails)</i-button>
      <i-button @click="confirm({ title: 'Leave this page?', onOk: () => (log = 'Left'), onCancel: () => (log = 'Stayed') })">Leave the page</i-button>
    </div>
    <p class="text-sm text-ink-muted" data-testid="posts">Posts: {{ posts }}</p>
    <p class="text-sm text-ink-muted" data-testid="log">Last answer: {{ log }}</p>
  </div>
</template>
