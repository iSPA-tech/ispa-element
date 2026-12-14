<script setup lang="ts">
import { h } from 'vue'

// What the ant-design-vue button styles become: link and dashed variants, and the danger and ghost modifiers.
const plus = () => h('svg', { class: 'size-3.5', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'aria-hidden': 'true' }, [h('path', { d: 'M8 3v10M3 8h10' })])
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="button-styles">
      <h2 id="button-styles" class="text-sm font-semibold">Styles</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-button size="base" variant="primary">Primary</i-button>
        <i-button size="base">Default</i-button>
        <i-button size="base" variant="dashed" :icon="plus">Dashed</i-button>
        <i-button size="base" variant="text" data-testid="text-button">Text</i-button>
        <i-button size="base" variant="ghost">Ghost</i-button>
        <i-button size="base" variant="link">Link</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="button-danger">
      <h2 id="button-danger" class="text-sm font-semibold">Danger</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-button size="base" variant="primary" danger>Delete</i-button>
        <i-button size="base" danger>Delete</i-button>
        <i-button size="base" variant="dashed" danger>Delete</i-button>
        <i-button size="base" variant="text" danger>Delete</i-button>
        <i-button size="base" variant="link" danger>Delete</i-button>
        <i-button size="base" variant="primary" danger disabled>Disabled</i-button>
      </div>
    </section>

    <section class="space-y-2 rounded-lg bg-primary-soft p-4" aria-labelledby="button-ghost">
      <h2 id="button-ghost" class="text-sm font-semibold">Ghost, on a coloured background</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-button size="base" variant="primary" ghost>Primary</i-button>
        <i-button size="base" ghost>Default</i-button>
        <i-button size="base" ghost danger>Danger</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="button-scale">
      <h2 id="button-scale" class="text-sm font-semibold">The control scale</h2>
      <div class="flex flex-wrap items-end gap-2">
        <i-button v-for="size in sizes" :key="size" :size="size" variant="primary" :data-size-example="size">{{ size }}</i-button>
      </div>
    </section>
  </div>
</template>
