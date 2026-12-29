<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput, ISelect } from '@ispa-tech/element-vue'
import { computed, reactive, watch } from 'vue'
import { ClearIcon, SearchIcon } from '../icons'
import type { Messages } from '../locales/en'
import type { Filters, Status } from '../types'

const props = defineProps<{
  value: Filters
  /** Number of results, or null while it is unknown. */
  count: number | null
  statuses: Messages['statuses']
  text: Messages['filter']
  onApply: (filters: Filters) => void
}>()

// What the person is typing. It reaches the list only on Apply or Enter.
const draft = reactive<Filters>({ q: '', status: '' })
// One source per value: a page change must not overwrite what is typed and not yet applied.
watch(
  [() => props.value.q, () => props.value.status],
  () => Object.assign(draft, { q: props.value.q, status: props.value.status }),
  { immediate: true },
)

const options = computed(() => [
  { value: '', label: props.text.allStatuses },
  ...(Object.keys(props.statuses) as Status[]).map((value) => ({ value, label: props.statuses[value] })),
])

const apply = () => props.onApply({ q: draft.q.trim(), status: draft.status })
function clear() {
  Object.assign(draft, { q: '', status: '' })
  props.onApply({ q: '', status: '' })
}
</script>

<template>
  <div>
    <!-- `name` prefixes the control ids, so two forms with a `name` field do not collide. -->
    <i-form name="filter" :model="draft" layout="vertical" role="search" class="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,1fr)_14rem_auto]" @finish="apply">
      <i-form-item :label="text.name" name="q" class="mb-0">
        <i-input v-model="draft.q" :placeholder="text.namePlaceholder" autocomplete="off" />
      </i-form-item>
      <i-form-item :label="text.status" name="status" class="mb-0">
        <i-select v-model="draft.status" :options="options" class="w-full" />
      </i-form-item>
      <div class="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
        <i-button native-type="submit" variant="primary" :icon="SearchIcon">{{ text.apply }}</i-button>
        <i-button :icon="ClearIcon" data-test="clear" @click="clear">{{ text.clear }}</i-button>
      </div>
    </i-form>
    <p class="mt-3 text-sm text-ink-muted" role="status" data-test="count">{{ count === null ? text.loading : text.results(count) }}</p>
  </div>
</template>
