<script setup lang="ts">
import { IAlert, IButton, IEmpty, ITable, ITag } from '@ispa-tech/element-vue'
import { computed, ref, watch } from 'vue'
import { EditIcon, ClearIcon, RetryIcon } from '../icons'
import type { Messages } from '../locales/en'
import type { ListQuery, ListResult, Person, Status } from '../types'
import { useListRows } from './use-list-query'
import { useRowFocus } from './use-row-focus'

const props = defineProps<{
  query: ListQuery
  pageSize: number
  /** Change it to fetch the same query again without covering the rows, for example after a save. */
  refreshKey?: number
  locale: string
  roles: Messages['roles']
  statuses: Messages['statuses']
  text: Messages['list']
  load: (query: ListQuery, signal: AbortSignal) => Promise<ListResult>
  onLoaded: (total: number | null) => void
  /** `correction` marks a page that no longer exists, so the change is not one the person asked for. */
  onPageChange: (page: number, correction?: boolean) => void
  onClearFilters: () => void
  onEdit: (person: Person) => void
}>()

const region = ref<HTMLElement>()

const { rows, total, loading, failed, shown, filtered, page, toPage, reload, refresh } = useListRows(() => props.query, {
  load: (query, signal) => props.load(query, signal),
  pageSize: props.pageSize,
  isFiltered: (query) => Boolean(query.q || query.status),
  onPageChange(next, correction) {
    // The rows are inert while the last page loads, so the focus waits on the list.
    if (correction && region.value?.contains(document.activeElement)) region.value.focus()
    props.onPageChange(next, correction)
  },
})
watch(() => props.refreshKey, refresh)
// `null` while loading, and after a failure with no rows to count.
watch(
  () => (loading.value || (failed.value && !rows.value.length) ? null : total.value),
  (value) => props.onLoaded(value),
  { immediate: true },
)

const { opened, focusRow } = useRowFocus(region, rows)
function edit(person: Person) {
  opened(person.id)
  props.onEdit(person)
}

defineExpose({
  reload,
  focusRow: (id: string) => (loading.value ? region.value?.focus() : focusRow(id)),
})

const date = computed(() => new Intl.DateTimeFormat(props.locale, props.locale.startsWith('vi') ? { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' } : { dateStyle: 'medium', timeZone: 'UTC' }))
const formatDate = (iso: string) => date.value.format(new Date(`${iso}T00:00:00Z`))

const STATUS_COLORS: Record<Status, string> = { active: 'success', invited: 'processing', suspended: 'warning' }

// Below 768px (`md`) only Name and Actions remain, and the name cell carries the other values.
const columns = computed(() => [
  { title: props.text.name, dataIndex: 'name', key: 'name' },
  { title: props.text.email, dataIndex: 'email', key: 'email', responsive: ['md' as const] },
  { title: props.text.role, dataIndex: 'role', key: 'role', responsive: ['md' as const] },
  { title: props.text.status, dataIndex: 'status', key: 'status', responsive: ['md' as const] },
  { title: props.text.joined, dataIndex: 'joined', key: 'joined', responsive: ['lg' as const] },
  { title: props.text.actions, key: 'actions', align: 'right' as const },
])

const pagination = computed(() => ({ current: page.value, pageSize: props.pageSize, total: total.value, hideOnSinglePage: true, showSizeChanger: false }))
</script>

<template>
  <section ref="region" :aria-label="text.label" tabindex="-1">
    <i-alert v-if="failed" variant="danger" :message="text.failed" class="mb-3">
      <template #action>
        <i-button :icon="RetryIcon" data-test="retry" @click="reload">{{ text.retry }}</i-button>
      </template>
    </i-alert>

    <i-table
      v-if="!failed || rows.length"
      :columns="columns"
      :data-source="rows"
      row-key="id"
      size="small"
      :loading="loading"
      :pagination="pagination"
      @change="(page: { current: number }) => toPage(page.current)"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">
          <div class="font-medium wrap-anywhere">{{ record.name }}</div>
          <div class="mt-1 text-ink-muted wrap-anywhere md:hidden">{{ record.email }}</div>
          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 md:hidden">
            <i-tag :color="STATUS_COLORS[record.status as Status]">{{ statuses[record.status as Status] }}</i-tag>
            <span class="text-ink-muted">{{ roles[record.role as Person['role']] }}</span>
          </div>
          <div class="mt-1 text-ink-muted lg:hidden">{{ text.joined }}: {{ formatDate(record.joined as string) }}</div>
        </template>
        <span v-else-if="column.key === 'email'" class="wrap-anywhere">{{ record.email }}</span>
        <template v-else-if="column.key === 'role'">{{ roles[record.role as Person['role']] }}</template>
        <i-tag v-else-if="column.key === 'status'" :color="STATUS_COLORS[record.status as Status]">{{ statuses[record.status as Status] }}</i-tag>
        <span v-else-if="column.key === 'joined'" class="whitespace-nowrap">{{ formatDate(record.joined as string) }}</span>
        <i-button
          v-else-if="column.key === 'actions'"
         
          :icon="EditIcon"
          :aria-label="text.editName(record.name as string)"
          :data-edit-id="record.id"
          @click="edit(record as Person)"
        >
          {{ text.edit }}
        </i-button>
      </template>

      <template #emptyText>
        <div v-if="loading" class="py-8">{{ text.loading }}</div>
        <i-empty v-else-if="filtered" class="py-6 wrap-anywhere" :title="text.noMatchTitle" :description="text.noMatchDescription(shown.q)">
          <template #action>
            <i-button :icon="ClearIcon" data-test="empty-clear" @click="onClearFilters">{{ text.clear }}</i-button>
          </template>
        </i-empty>
        <i-empty v-else class="py-6" :title="text.noneTitle" :description="text.noneDescription" />
      </template>
    </i-table>
  </section>
</template>
