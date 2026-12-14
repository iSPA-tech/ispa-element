<script setup lang="ts">
import { ref } from 'vue'

const tab = ref('profile')
const card = ref('a')
const changes = ref(0)
const draft = ref('')
</script>

<template>
  <div class="space-y-8 p-6">
    <section class="space-y-2" aria-labelledby="tabs-line">
      <h2 id="tabs-line" class="text-sm font-semibold">Line tabs, one disabled</h2>
      <i-tabs v-model="tab" aria-label="Account sections" @change="changes++">
        <i-tab-panel key="profile" tab="Profile">
          <p data-testid="body-profile" class="text-sm">Profile settings.</p>
          <label class="mt-2 block text-sm">Draft <input v-model="draft" class="ml-2 rounded border border-border px-2 py-1" data-testid="draft" /></label>
        </i-tab-panel>
        <i-tab-panel key="billing" tab="Billing" disabled><p class="text-sm">Billing settings.</p></i-tab-panel>
        <i-tab-panel key="security" tab="Security"><p data-testid="body-security" class="text-sm">Security settings.</p></i-tab-panel>
        <i-tab-panel key="team"><template #tab>Team <span class="ml-1 rounded-full bg-primary-soft px-1.5 text-xs">3</span></template><p data-testid="body-team" class="text-sm">Team members.</p></i-tab-panel>
      </i-tabs>
      <p class="text-sm text-ink-muted" data-testid="state">Chosen: {{ tab }}, changes: {{ changes }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="tabs-card">
      <h2 id="tabs-card" class="text-sm font-semibold">Card tabs, large</h2>
      <i-tabs v-model="card" type="card" size="lg" aria-label="Report views">
        <i-tab-panel key="a" tab="Overview"><p class="text-sm">Overview body.</p></i-tab-panel>
        <i-tab-panel key="b" tab="Details"><p class="text-sm">Details body.</p></i-tab-panel>
      </i-tabs>
    </section>
  </div>
</template>
