<script setup lang="ts">
// A select whose options come from the server as the person types.
import { ISelect } from '@ispa-tech/element-vue'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Option = { value: number; label: string }

const props = defineProps<{ search: (term: string, signal: AbortSignal) => Promise<Option[]> }>()

const value = ref<number>()
/** Kept with its label: the next search may not contain the chosen option. */
const chosen = shallowRef<Option>()
const found = shallowRef<Option[]>([])
const loading = ref(false)
const failed = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let request = 0
let controller: AbortController | undefined

async function fetchOptions(term: string) {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  failed.value = false
  try {
    const answer = await props.search(term, controller.signal)
    if (mine === request) found.value = answer
  } catch {
    if (mine === request) {
      found.value = []
      failed.value = true
    }
  } finally {
    if (mine === request) loading.value = false
  }
}

function onSearch(term: string) {
  clearTimeout(timer)
  loading.value = true
  // Older answers are for older words from this moment, not only from the next request.
  request++
  controller?.abort()
  timer = setTimeout(() => fetchOptions(term.trim()), 250)
}
function onChange(next: unknown) {
  chosen.value = [...found.value, chosen.value].find((o) => o?.value === next)
}
const options = () =>
  chosen.value && !found.value.some((o) => o.value === chosen.value!.value) ? [chosen.value, ...found.value] : found.value

onMounted(() => {
  loading.value = true
  void fetchOptions('')
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  controller?.abort()
})
</script>

<template>
  <div class="flex flex-col gap-1">
    <label class="flex flex-col gap-1 text-sm">
      Person
      <ISelect
        v-model="value"
        :options="options()"
        show-search
        :filter-option="false"
        :loading="loading"
        :status="failed ? 'error' : ''"
        allow-clear
        placeholder="Type a name"
        :not-found-content="loading ? 'Searching' : 'Nobody found'"
        @search="onSearch"
        @change="onChange"
      />
    </label>
    <!-- The list is closed most of the time: a failure has to be readable outside it too. -->
    <p v-if="failed" role="alert" class="text-sm text-danger-ink">The search failed. Type again to retry.</p>
    <p role="status" class="text-sm text-ink-muted">{{ chosen && value !== undefined ? `Chosen: ${chosen.label}` : 'Nobody chosen' }}</p>
  </div>
</template>
