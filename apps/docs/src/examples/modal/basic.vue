<script setup lang="ts">
import { ref } from 'vue'

const rename = ref(false)
const name = ref('Liturgy')
const saved = ref('Nothing yet')
const saving = ref(false)
const list = ref(false)
const info = ref(false)
const outer = ref(false)
const inner = ref(false)
const log = ref('Nothing yet')
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

async function save() {
  saving.value = true
  await wait(600)
  saving.value = false
  saved.value = `Saved ${name.value}`
  rename.value = false
}
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="modal-basic">
      <h2 id="modal-basic" class="text-sm font-semibold">Rename with OK and Cancel</h2>
      <p class="text-sm text-ink-muted">OK keeps a spinner while the save runs. Escape, Cancel, the close button and the dark area all cancel.</p>
      <div class="flex flex-wrap items-center gap-3">
        <i-button @click="rename = true">Rename tag</i-button>
        <span class="text-sm text-ink-muted" data-testid="saved">Last result: {{ saved }}</span>
      </div>
      <i-modal v-model="rename" title="Rename the tag" ok-text="Save" :confirm-loading="saving" @ok="save" @cancel="log = 'Rename cancelled'">
        <label class="block text-sm" for="tag-name">Name</label>
        <i-input id="tag-name" v-model="name" />
      </i-modal>
    </section>

    <section class="space-y-2" aria-labelledby="modal-options">
      <h2 id="modal-options" class="text-sm font-semibold">Centered, no footer, mask that does not close</h2>
      <div class="flex flex-wrap gap-3">
        <i-button @click="info = true">Centered notice</i-button>
        <i-button @click="list = true">Pinned dialog</i-button>
      </div>
      <i-modal v-model="info" title="Maintenance tonight" centered :footer="null" :width="420">
        <p>The site is read-only from 22:00 to 23:00.</p>
      </i-modal>
      <i-modal v-model="list" title="Pinned dialog" :mask-closable="false" :keyboard="false" ok-text="Understood" @ok="list = false">
        <p>Only the Understood button closes this one.</p>
      </i-modal>
    </section>

    <section class="space-y-2" aria-labelledby="modal-nested">
      <h2 id="modal-nested" class="text-sm font-semibold">A modal opened from a modal</h2>
      <i-button @click="outer = true">Open first</i-button>
      <i-modal v-model="outer" title="First dialog" :footer="null">
        <p class="mb-3">The second dialog stacks on top; Escape closes it first.</p>
        <i-button @click="inner = true">Open second</i-button>
        <i-modal v-model="inner" title="Second dialog" ok-text="Done" @ok="inner = false" @cancel="inner = false">
          <p>On top of the first.</p>
        </i-modal>
      </i-modal>
      <p class="text-sm text-ink-muted" data-testid="log">Last event: {{ log }}</p>
    </section>
  </div>
</template>
