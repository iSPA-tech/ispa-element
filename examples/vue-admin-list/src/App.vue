<script setup lang="ts">
import { IButton, ISelect, IToast, message } from '@ispa-tech/element-vue'
import { computed, ref } from 'vue'
import EditForm from './blocks/EditForm.vue'
import FilterBar from './blocks/FilterBar.vue'
import RecordList from './blocks/RecordList.vue'
import { useUrlQuery } from './blocks/use-list-query'
import { historySource, type UrlSource } from './blocks/url-source'
import { matches, PAGE_SIZE, type FakeApi, type SimulateMode } from './fake-api'
import { RetryIcon } from './icons'
import type { Messages } from './locales/en'
import type { ListQuery, Person } from './types'
import { readQuery, writeQuery } from './url-query'

/** `source` is where the query lives; an app with a router gives its own (see `routed/`). */
const { source = historySource, ...props } = defineProps<{ api: FakeApi; messages: Messages; source?: UrlSource }>()

const { query, apply: applyFilters, clear: clearFilters, setPage, correctPage } = useUrlQuery<ListQuery>({ read: readQuery, write: writeQuery, cleared: { q: '', status: '' }, source })
const changePage = (page: number, correction?: boolean) => (correction ? correctPage(page) : setPage(page))

const count = ref<number | null>(null)
const refreshKey = ref(0)
const list = ref<InstanceType<typeof RecordList>>()

const editingId = ref<string | null>(null)
/** The row to return the focus to when the dialog closes. */
let openedFrom = ''
function edit(person: Person) {
  openedFrom = person.id
  editingId.value = person.id
}
function saved(person: Person) {
  editingId.value = null
  refreshKey.value++
  // With a real backend, take this from the save response instead of checking it here.
  if (matches(person, query.value)) message.success(props.messages.edit.saved)
  else message.success(props.messages.edit.savedHidden, 6)
}

// Simulate control.
const mode = computed(() => props.api.mode.value)
const modeOptions = computed(() => (Object.keys(props.messages.simulate.modes) as SimulateMode[]).map((value) => ({ value, label: props.messages.simulate.modes[value] })))
function setMode(next: SimulateMode) {
  const wasEmpty = mode.value === 'empty'
  props.api.mode.value = next
  if (next === 'empty' || wasEmpty) list.value?.reload()
}

const otherLanguageHref = computed(() => {
  const params = new URLSearchParams(writeQuery(source.read(), query.value))
  if (params.get('lang') === 'vi') params.delete('lang')
  else params.set('lang', 'vi')
  return `?${params}`
})
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-4 p-3 sm:p-6">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="text-xl font-semibold">{{ messages.title }}</h1>
      <i-button variant="link" :href="otherLanguageHref">{{ messages.otherLanguage }}</i-button>
    </header>

    <div class="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border-strong p-3 text-sm">
      <span class="font-medium" aria-hidden="true">{{ messages.simulate.label }}</span>
      <i-select class="w-60 max-w-full" :aria-label="messages.simulate.label" :model-value="mode" :options="modeOptions" @update:model-value="setMode($event as SimulateMode)" />
      <i-button :icon="RetryIcon" data-test="reload" @click="list?.reload()">{{ messages.simulate.reload }}</i-button>
    </div>

    <div class="rounded-lg bg-surface p-3 sm:p-4">
      <FilterBar :value="query" :count="count" :statuses="messages.statuses" :text="messages.filter" :on-apply="applyFilters" />
    </div>

    <div class="rounded-lg bg-surface p-2 sm:p-4">
      <RecordList
        ref="list"
        :query="query"
        :page-size="PAGE_SIZE"
        :refresh-key="refreshKey"
        :locale="messages.locale"
        :roles="messages.roles"
        :statuses="messages.statuses"
        :text="messages.list"
        :load="api.list"
        :on-loaded="(total) => (count = total)"
        :on-page-change="changePage"
        :on-clear-filters="clearFilters"
        :on-edit="edit"
      />
    </div>

    <EditForm
      :record-id="editingId"
      :roles="messages.roles"
      :statuses="messages.statuses"
      :text="messages.edit"
      :load="api.get"
      :save="api.save"
      :on-close="() => (editingId = null)"
      :on-saved="saved"
      :on-after-close="() => list?.focusRow(openedFrom)"
    />
    <i-toast />
  </main>
</template>
