<!--
  What it does: Vertical list of records, each drawn by a slot, with lines between them.
  How to use it: props dataSource, itemLayout, split; slots renderItem, default, empty; events none.
  Footprint: fluid.
  Needs: list-item, list-item-meta.
  Docs: https://element.ispa.tech/components/list
-->
<script setup lang="ts">
import { computed, useSlots, type PropType } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IList' })

const props = defineProps({
  dataSource: { type: Array as PropType<unknown[]>, default: () => [] },
  itemLayout: { type: String, default: 'horizontal' },
  split: { type: Boolean, default: true },
})

const config = useIspaConfig()
const slots = useSlots()
// With no records and nothing written by hand the list shows its empty text.
const empty = computed(() => props.dataSource.length === 0 && !slots.default)
</script>

<template>
  <div v-if="empty" class="i-list px-3 py-8 text-center text-sm text-ink-faint" data-part="empty"><slot name="empty">{{ config.t('ispa.list.empty', 'No data') }}</slot></div>
  <ul v-else role="list" class="i-list group/list m-0 list-none p-0" :data-split="split ? 'true' : undefined" :data-layout="itemLayout === 'vertical' ? 'vertical' : 'horizontal'">
    <template v-for="(item, index) in dataSource" :key="index"><slot name="renderItem" :item="item" :index="index" /></template>
    <slot />
  </ul>
</template>
