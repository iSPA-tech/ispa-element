<script setup lang="ts">
import { ref } from 'vue'

const name = ref('Amelia Carter')
const email = ref('')
const password = ref('correct horse')
const keyword = ref('')
const searched = ref('')
const site = ref('newschool')
const bio = ref('Hi there 👋')
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="input-basic">
      <h2 id="input-basic" class="text-sm font-semibold">Text, with clear and count</h2>
      <i-input v-model="name" aria-label="Full name" allow-clear show-count :maxlength="60" data-testid="name" />
      <i-input v-model="email" type="email" placeholder="name@example.com" aria-label="Email" autocomplete="off" />
    </section>

    <section class="space-y-2" aria-labelledby="input-password">
      <h2 id="input-password" class="text-sm font-semibold">Password and search</h2>
      <i-input v-model="password" type="password" aria-label="Password" autocomplete="new-password" data-testid="password" />
      <i-input v-model="keyword" type="search" allow-clear placeholder="Search posts" aria-label="Search posts" data-testid="search" @search="searched = $event" />
      <p class="text-sm text-ink-muted" data-testid="searched">Searched: {{ searched }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="input-addons">
      <h2 id="input-addons" class="text-sm font-semibold">Prefix, suffix and addons</h2>
      <i-input v-model="site" addon-before="https://" addon-after=".org" aria-label="Site address" />
      <i-input v-model="bio" aria-label="Short bio" show-count>
        <template #prefix><i-icon icon="account-group" :size="16" aria-hidden="true" /></template>
        <template #suffix><span class="text-xs">optional</span></template>
      </i-input>
    </section>

    <section class="space-y-2" aria-labelledby="input-states">
      <h2 id="input-states" class="text-sm font-semibold">States</h2>
      <i-input model-value="Cannot edit" disabled aria-label="Disabled" />
      <i-input model-value="Read only" readonly aria-label="Read only" />
      <i-input model-value="not-an-email" status="error" aria-label="With an error" aria-describedby="input-error" />
      <p id="input-error" class="text-xs text-danger-ink">Enter a valid email address.</p>
      <i-input model-value="Almost full" status="warning" aria-label="With a warning" />
    </section>

    <section class="space-y-2" aria-labelledby="input-sizes">
      <h2 id="input-sizes" class="text-sm font-semibold">Sizes, level with the buttons</h2>
      <div v-for="size in sizes" :key="size" class="flex items-center gap-2" :data-row="size">
        <i-input :model-value="size" :size="size" :aria-label="`Size ${size}`" class="w-40" />
        <i-button :size="size" variant="primary">Save</i-button>
      </div>
    </section>
  </div>
</template>
