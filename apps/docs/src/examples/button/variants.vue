<script setup lang="ts">
const semantic = ['default', 'primary', 'ghost', 'success', 'warning', 'danger', 'info']
const palette = ['gray', 'red', 'yellow', 'green', 'blue', 'indigo', 'purple', 'pink']
const sizes = ['xs', 'sm', 'base', 'md', 'lg']
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="button-semantic">
      <h2 id="button-semantic" class="text-sm font-semibold">Variants</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-button v-for="v in semantic" :key="v" :variant="v">{{ v }}</i-button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <i-button v-for="v in semantic" :key="v" :variant="v" disabled>{{ v }}</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="button-palette">
      <h2 id="button-palette" class="text-sm font-semibold">Palette colours (existing call sites)</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-button v-for="v in palette" :key="v" :variant="v">{{ v }}</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="button-sizes">
      <h2 id="button-sizes" class="text-sm font-semibold">Sizes and shapes</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-button v-for="s in sizes" :key="s" :size="s" variant="primary">Size {{ s }}</i-button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <i-button shape="flat">Flat</i-button>
        <i-button>Default</i-button>
        <i-button shape="circle">Circle</i-button>
        <i-button shape="circle" aria-label="Settings" title="Settings">
          <template #icon><i-icon icon="cog" :size="16" aria-hidden="true" /></template>
        </i-button>
        <i-button variant="primary">
          <template #icon><i-icon icon="check" :size="16" aria-hidden="true" /></template>
          Save changes
        </i-button>
      </div>
      <i-button block>Block button</i-button>
    </section>
  </div>
</template>
