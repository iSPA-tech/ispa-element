<script setup lang="ts">
import { h, ref } from 'vue'
import { message } from '@ispa-tech/element-vue'

const restored = ref(0)

// The same key makes the second message replace the first in place.
function publish() {
  message.loading({ content: 'Publishing the post', key: 'publish', duration: 0 })
  window.setTimeout(() => message.success({ content: 'Post published', key: 'publish' }), 1200)
}

// Content can be a VNode when the message needs a button.
function removeTag() {
  const close = message.success({
    duration: 8,
    content: h('span', [
      'Tag "Featured" removed. ',
      h(
        'button',
        {
          type: 'button',
          class: 'font-medium underline cursor-pointer',
          onClick: () => {
            restored.value += 1
            close()
          },
        },
        'Undo',
      ),
    ]),
  })
}
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="toast-variants">
      <h2 id="toast-variants" class="text-sm font-semibold">Variants</h2>
      <p class="text-sm text-ink-muted">Each message leaves after 3 seconds unless a duration is given. Hover or focus a message to keep it.</p>
      <div class="flex flex-wrap gap-2">
        <i-button @click="message.success('Changes saved')">Success</i-button>
        <i-button @click="message.info('A new version is available')">Info</i-button>
        <i-button @click="message.warning('Storage is almost full', 6)">Warning (6s)</i-button>
        <i-button variant="danger" @click="message.error('Could not save. Check the connection and try again.', 0)">Error (stays)</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="toast-flow">
      <h2 id="toast-flow" class="text-sm font-semibold">Loading, then a result</h2>
      <div class="flex flex-wrap gap-2">
        <i-button variant="primary" @click="publish">Publish</i-button>
        <i-button @click="removeTag">Remove a tag (with Undo)</i-button>
        <i-button variant="ghost" @click="message.destroy()">Close all</i-button>
      </div>
      <p class="text-sm text-ink-muted" data-testid="restored">Undo used: {{ restored }}</p>
    </section>
  </div>
</template>
