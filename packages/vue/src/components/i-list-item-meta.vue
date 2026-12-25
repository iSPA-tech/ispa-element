<!--
  What it does: Title and description of a list item, with an optional avatar before them.
  How to use it: props title, description; slots avatar, title, description; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/list-item-meta
-->
<script setup lang="ts">
defineOptions({ name: 'IListItemMeta' })

defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
})
</script>

<template>
  <div class="i-list-item-meta flex items-start gap-4">
    <div v-if="$slots.avatar" class="shrink-0" data-part="avatar"><slot name="avatar" /></div>
    <div class="min-w-0 flex-1">
      <div v-if="title || $slots.title" class="text-base font-semibold text-ink" data-part="title"><slot name="title">{{ title }}</slot></div>
      <div v-if="description || $slots.description" class="text-sm text-ink-muted" data-part="description"><slot name="description">{{ description }}</slot></div>
    </div>
  </div>
</template>
