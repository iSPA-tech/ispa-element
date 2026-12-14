<script setup lang="ts">
import { ref } from 'vue'

const right = ref(false)
const left = ref(false)
const bottom = ref(false)
const title = ref('Spring retreat')
const log = ref('Nothing yet')
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="drawer-basic">
      <h2 id="drawer-basic" class="text-sm font-semibold">Edit in a panel from the right</h2>
      <p class="text-sm text-ink-muted">The close button, Escape and the dark area all emit close; the page decides whether to close.</p>
      <div class="flex flex-wrap items-center gap-3">
        <i-button @click="right = true">Edit post</i-button>
        <i-button @click="left = true">Navigation</i-button>
        <i-button @click="bottom = true">Activity</i-button>
      </div>
      <p class="text-sm text-ink-muted" data-testid="log">Last event: {{ log }}</p>

      <i-drawer v-model="right" title="Edit post" :width="480" @close="log = 'Edit closed'" @after-open-change="(open: boolean) => (log = open ? 'Edit opened' : 'Edit settled')">
        <template #extra><i-button size="xs" @click="log = 'Help clicked'">Help</i-button></template>
        <label class="block text-sm" for="post-title">Title</label>
        <i-input id="post-title" v-model="title" />
        <template #footer>
          <div class="flex justify-end gap-2">
            <i-button size="base" @click="right = false">Cancel</i-button>
            <i-button size="base" variant="primary" @click="((log = 'Saved'), (right = false))">Save</i-button>
          </div>
        </template>
      </i-drawer>

      <i-drawer v-model="left" title="Navigation" placement="left" :width="280" :mask-closable="false" destroy-on-close>
        <ul class="space-y-2 text-sm"><li>Posts</li><li>Media</li><li>Settings</li></ul>
      </i-drawer>

      <i-drawer v-model="bottom" title="Activity" placement="bottom" :height="260" :keyboard="false">
        <p class="text-sm">Escape does not close this one; use the close button.</p>
      </i-drawer>
    </section>
  </div>
</template>
