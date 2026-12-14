<script setup lang="ts">
import { ref } from 'vue'

const variants = ['default', 'secondary', 'primary', 'success', 'warning', 'danger', 'info']
const all = ['Read posts', 'Edit posts', 'Publish posts', 'Manage users']
const permissions = ref([...all])

function remove(name: string) {
  permissions.value = permissions.value.filter((p) => p !== name)
}
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="badge-variants">
      <h2 id="badge-variants" class="text-sm font-semibold">Variants</h2>
      <p class="flex flex-wrap items-center gap-2">
        <i-badge v-for="v in variants" :key="v" :variant="v">{{ v }}</i-badge>
      </p>
      <p class="flex flex-wrap items-center gap-2">
        <i-badge v-for="v in variants" :key="v" :variant="v" dot>{{ v }}</i-badge>
      </p>
    </section>

    <section class="space-y-2" aria-labelledby="badge-sizes">
      <h2 id="badge-sizes" class="text-sm font-semibold">Sizes</h2>
      <p class="flex flex-wrap items-center gap-2">
        <i-badge size="sm" variant="success">Active (sm)</i-badge>
        <i-badge variant="success">Active (md)</i-badge>
        <i-badge size="lg" variant="success">Active (lg)</i-badge>
        <i-badge size="lg" variant="warning" dot>Inactive (lg, dot)</i-badge>
      </p>
    </section>

    <section class="space-y-2" aria-labelledby="badge-remove">
      <h2 id="badge-remove" class="text-sm font-semibold">Removable</h2>
      <p class="text-sm text-ink-muted">The page removes the badge when its button is activated.</p>
      <ul class="flex flex-wrap items-center gap-2" aria-label="Permissions of the Editor role">
        <li v-for="name in permissions" :key="name">
          <i-badge variant="primary" dismissible @dismiss="remove(name)">{{ name }}</i-badge>
        </li>
      </ul>
      <p v-if="!permissions.length" class="text-sm text-ink-muted">This role has no permissions.</p>
      <i-button @click="permissions = [...all]">Restore permissions</i-button>
    </section>
  </div>
</template>
