<script setup lang="ts">
import { ref } from 'vue'
import { message } from '@ispa-tech/element-vue'

const posts = ref(['Spring offers', 'Welcome to the site'])
const removed = ref<string | null>(null)

// The message offers Undo; the action runs in code and the message closes itself.
function remove(title: string) {
  posts.value = posts.value.filter((p) => p !== title)
  removed.value = title
  message.success({
    content: 'Post deleted',
    action: { label: 'Undo', onClick: () => { posts.value = [...posts.value, title].sort(); removed.value = null } },
  })
}
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="max-w-prose text-sm text-ink-muted">A message can carry a button. Undo restores the post and closes the message. A message with a button stays for at least 10 seconds.</p>
    <ul class="space-y-2" data-testid="posts">
      <li v-for="post in posts" :key="post" class="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
        <span>{{ post }}</span>
        <i-button size="sm" variant="danger" @click="remove(post)">Delete {{ post }}</i-button>
      </li>
    </ul>
  </div>
</template>
