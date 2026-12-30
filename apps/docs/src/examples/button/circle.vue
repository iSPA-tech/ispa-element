<script setup lang="ts">
const sizes = ['xs', 'sm', 'base', 'md', 'lg']
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="text-sm text-ink-muted">
      An icon with no text beside it makes a circle, at every size and while it loads. Such a button needs a name of its own. With text it is a pill.
    </p>
    <div class="flex flex-wrap items-center gap-2" data-circles>
      <i-button v-for="size in sizes" :key="size" shape="circle" :size="size" :aria-label="`Settings ${size}`">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
    </div>
    <div class="flex flex-wrap items-center gap-2" data-circles>
      <i-button shape="circle" variant="primary" aria-label="Primary">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
      <i-button shape="circle" danger aria-label="Remove">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
      <i-button shape="circle" variant="ghost" aria-label="Ghost">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
      <i-button shape="circle" variant="dashed" aria-label="Dashed">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
      <i-button shape="circle" disabled aria-label="Off">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
      <i-button shape="circle" variant="primary" disabled aria-label="Off primary">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
      <i-button shape="circle" href="#circle" aria-label="Link">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
    </div>
    <div class="flex flex-wrap items-center gap-2" data-circles>
      <i-button v-for="size in sizes" :key="size" shape="circle" :size="size" variant="primary" loading :aria-label="`Busy ${size}`">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
      </i-button>
    </div>
    <div class="flex flex-wrap items-center gap-2" data-pills>
      <i-button shape="circle">
        <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
        Settings
      </i-button>
    </div>
  </div>
</template>
