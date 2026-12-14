<script setup lang="ts">
import { ref } from 'vue'

const log = ref('Nothing yet')
const open = ref(false)
const run = ({ key }: { key: string }) => {
  log.value = `Chose ${key}`
}
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="dropdown-basic">
      <h2 id="dropdown-basic" class="text-sm font-semibold">Menu opened by a click</h2>
      <p class="text-sm text-ink-muted">A mouse click keeps the focus on the button. Enter, Space or ArrowDown opens it and focuses the first item.</p>
      <div class="pt-2">
        <i-dropdown :trigger="['click']" placement="bottomRight">
          <i-button>Actions</i-button>
          <template #overlay>
            <i-menu @click="run">
              <i-menu-item key="edit">Edit</i-menu-item>
              <i-menu-item key="copy" disabled>Copy</i-menu-item>
              <i-menu-divider />
              <i-menu-item key="remove" danger>Delete</i-menu-item>
            </i-menu>
          </template>
        </i-dropdown>
      </div>
      <p class="text-sm text-ink-muted" data-testid="log">Last choice: {{ log }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dropdown-hover">
      <h2 id="dropdown-hover" class="text-sm font-semibold">Hover, and controlled</h2>
      <div class="flex flex-wrap items-center gap-3 pt-2">
        <i-dropdown>
          <i-button>Hover me</i-button>
          <template #overlay>
            <i-menu @click="run"><i-menu-item key="one">One</i-menu-item><i-menu-item key="two">Two</i-menu-item></i-menu>
          </template>
        </i-dropdown>
        <i-dropdown v-model="open" :trigger="['click']">
          <i-button>Controlled</i-button>
          <template #overlay>
            <i-menu @click="run"><i-menu-item key="alpha">Alpha</i-menu-item></i-menu>
          </template>
        </i-dropdown>
        <span class="text-sm text-ink-muted" data-testid="state">{{ open ? 'open' : 'closed' }}</span>
      </div>
    </section>
  </div>
</template>
