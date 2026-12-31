<!-- One reader: account, books on loan and history. -->
<script setup lang="ts">
import { IAlert, IBreadcrumb, IButton, ICard, IDescriptions, IDescriptionsItem, IEmpty, IResult, ITag } from '@ispa-tech/element-vue'
import { computed, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import LoadError from '../components/LoadError.vue'
import LoansTable from '../components/LoansTable.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordLoading from '../components/RecordLoading.vue'
import ReaderDialog from '../components/ReaderDialog.vue'
import { formatDay } from '../domain/dates'
import { LOAN_LIMIT } from '../domain/rules'
import { clearMessage, done, problem } from '../notify'
import { useLoader } from '../use-loader'
import { useQuestion } from '../use-question'

const props = defineProps<{ id: string }>()
const router = useRouter()
const { data, loading, failed, reload } = useLoader(() => props.id, () => api.reader(props.id))
const reader = computed(() => data.value?.reader)

watchEffect(() => reader.value && (document.title = `${reader.value.name} · Library Desk`))

const editing = ref(false)
function saved() {
  editing.value = false
  done('Reader saved')
  void reload({ quiet: true })
}

const ask = useQuestion()
function toggleBlock() {
  const { id, name, status } = reader.value!
  const next = status === 'blocked' ? 'active' : 'blocked'
  ask({
    title: next === 'blocked' ? `Block ${name}?` : `Unblock ${name}?`,
    content: next === 'blocked' ? 'They cannot borrow or renew until you unblock the account. Books on loan can still be returned.' : 'They can borrow and renew again.',
    okText: next === 'blocked' ? 'Block account' : 'Unblock account',
    okType: next === 'blocked' ? 'danger' : 'primary',
    onOk: async () => {
      clearMessage()
      try {
        await api.setReaderStatus(id, next)
      } catch (error) {
        problem(error)
        throw error
      }
      done(next === 'blocked' ? 'Account blocked' : 'Account unblocked')
      await reload({ quiet: true })
    },
  })
}
</script>

<template>
  <i-breadcrumb :items="[{ label: 'Readers', to: '/readers' }, { label: reader?.name ?? 'Reader' }]" />

  <!-- While the reader loads, the page still has its level 1 heading. -->
  <h1 v-if="!reader && data !== null" class="sr-only">Reader</h1>
  <LoadError v-if="failed" class="mt-4" message="The reader did not load." @retry="reload()" />
  <RecordLoading v-if="loading" />
  <template v-else-if="data === null">
    <i-result status="404" title="Reader not found" sub-title="No reader has this address." :heading-level="1">
      <template #extra><i-button variant="primary" @click="router.push('/readers')">Back to readers</i-button></template>
    </i-result>
  </template>
  <div v-else-if="data && reader" class="mt-2 space-y-6">
    <PageHeader :title="reader.name">
      <i-button @click="toggleBlock">{{ reader.status === 'blocked' ? 'Unblock account' : 'Block account' }}</i-button>
      <i-button @click="editing = true">Edit</i-button>
      <i-button variant="primary" :disabled="Boolean(data.refusal)" @click="router.push({ path: '/lend', query: { reader: reader.id } })">Lend a book</i-button>
    </PageHeader>

    <i-alert v-if="data.refusal" variant="warning" :message="data.refusal" />

    <i-card>
      <i-descriptions class="-mb-4" :column="{ xs: 1, sm: 2, lg: 3 }">
        <i-descriptions-item label="Card">{{ reader.card }}</i-descriptions-item>
        <i-descriptions-item label="Email"><a :href="`mailto:${reader.email}`" class="text-primary-ink wrap-anywhere hover:underline">{{ reader.email }}</a></i-descriptions-item>
        <i-descriptions-item label="Member since">{{ formatDay(reader.joined) }}</i-descriptions-item>
        <i-descriptions-item label="Account"><i-tag :color="reader.status === 'blocked' ? 'error' : 'success'">{{ reader.status === 'blocked' ? 'Blocked' : 'Active' }}</i-tag></i-descriptions-item>
        <i-descriptions-item label="On loan">{{ reader.open }} of {{ LOAN_LIMIT }}</i-descriptions-item>
        <i-descriptions-item label="Overdue">{{ reader.overdue }}</i-descriptions-item>
      </i-descriptions>
    </i-card>

    <section aria-labelledby="on-loan">
      <h2 id="on-loan" class="text-base font-semibold">On loan</h2>
      <LoansTable class="mt-3" of="reader" :rows="data.open" @changed="reload({ quiet: true })">
        <template #empty><i-empty simple title="No books on loan" /></template>
      </LoansTable>
    </section>

    <section aria-labelledby="history">
      <h2 id="history" class="text-base font-semibold">Borrowing history</h2>
      <LoansTable class="mt-3" of="reader" :rows="data.history" returned-view>
        <template #empty><i-empty simple title="No returns yet" /></template>
      </LoansTable>
    </section>
  </div>

  <ReaderDialog v-if="editing" :reader-id="id" @saved="saved" @close="editing = false" />
</template>
