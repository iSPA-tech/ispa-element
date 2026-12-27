<script setup lang="ts">
import { IAlert, IButton, IEmpty, ITable, ITag } from '@ispa-tech/element-vue'
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { EditIcon, ClearIcon, RetryIcon } from '../icons'
import type { Messages } from '../locales/en'
import type { ListQuery, ListResult, Person, Status } from '../types'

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
  onPageChange: (page: number) => void
  onClearFilters: () => void
  onEdit: (person: Person) => void
}>()

const rows = shallowRef<Person[]>([])
const total = ref(0)
const loading = ref(true)
const failed = ref(false)
/** The query the shown rows belong to. It picks the empty state. */
const shown = shallowRef<ListQuery>({ ...props.query })
const region = ref<HTMLElement>()

const editButtons = () => Array.from(region.value?.querySelectorAll<HTMLElement>('[data-edit-id]') ?? [])
/** The position of the row whose Edit button was last pressed. */
let openedAt = 0
/** The row now at this position (the next one, or the previous one at the end), else the list itself. */
function focusPosition(index: number) {
  const buttons = editButtons()
  ;(buttons[Math.min(index, buttons.length - 1)] ?? region.value)?.focus()
}
function edit(person: Person) {
  openedAt = rows.value.findIndex((row) => row.id === person.id)
  props.onEdit(person)
}

let latest = 0
let controller: AbortController | undefined

async function run(quiet = false) {
  const id = ++latest
  const query = { ...props.query }
  controller?.abort()
  controller = new AbortController()
  if (!quiet) {
    loading.value = true
    props.onLoaded(null)
  }
  failed.value = false
  try {
    const result = await props.load(query, controller.signal)
    // A late answer of an older request is dropped, also when `load` ignores the signal.
    if (id !== latest) return
    // The page no longer exists (an old link, or the last row left the filter): go to the last one.
    if (!result.rows.length && result.total > 0) {
      // The rows are inert while the other page loads, so the focus waits on the list.
      if (region.value?.contains(document.activeElement)) region.value.focus()
      return props.onPageChange(Math.ceil(result.total / props.pageSize))
    }
    const hadFocus = region.value?.contains(document.activeElement)
    const focusedAt = editButtons().indexOf(document.activeElement as HTMLElement)
    rows.value = result.rows
    total.value = result.total
    shown.value = query
    loading.value = false
    props.onLoaded(result.total)
    if (hadFocus) {
      await nextTick()
      // The focused row is gone: move to its neighbour, so the keyboard user keeps their place.
      if (!region.value?.contains(document.activeElement)) focusPosition(focusedAt < 0 ? openedAt : focusedAt)
    }
  } catch {
    if (id !== latest) return
    loading.value = false
    failed.value = true
    // Rows of another query would mislead. Rows of the same query stay.
    if (!quiet) {
      rows.value = []
      total.value = 0
    }
  }
}

watch(() => [props.query.q, props.query.status, props.query.page], () => run(), { immediate: true })
watch(() => props.refreshKey, () => run(true))
onBeforeUnmount(() => controller?.abort())

defineExpose({
  reload: () => run(),
  focusRow(id: string) {
    if (loading.value) return region.value?.focus()
    const button = editButtons().find((item) => item.dataset.editId === id)
    if (button) button.focus()
    else focusPosition(openedAt)
  },
})

const filtered = computed(() => Boolean(shown.value.q || shown.value.status))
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

const pagination = computed(() => ({ current: props.query.page, pageSize: props.pageSize, total: total.value, hideOnSinglePage: true, showSizeChanger: false }))
</script>

<template>
  <section ref="region" :aria-label="text.label" tabindex="-1">
    <i-alert v-if="failed" variant="danger" :message="text.failed" class="mb-3">
      <template #action>
        <i-button :icon="RetryIcon" data-test="retry" @click="run()">{{ text.retry }}</i-button>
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
      @change="(page: { current: number }) => onPageChange(page.current)"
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
