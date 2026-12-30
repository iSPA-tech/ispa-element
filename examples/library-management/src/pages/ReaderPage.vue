<!-- One reader: account, books on loan and history. -->
<script setup lang="ts">
import { IAlert, IBreadcrumb, IButton, ICard, IDescriptions, IDescriptionsItem, IEmpty, IResult, ISkeleton, ITag, confirm, message } from '@ispa-tech/element-vue'
import { computed, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import LoadError from '../components/LoadError.vue'
import LoansTable from '../components/LoansTable.vue'
import PageHeader from '../components/PageHeader.vue'
import { formatDay } from '../domain/dates'
import { LOAN_LIMIT } from '../domain/rules'
import { useLoader } from '../use-loader'

const props = defineProps<{ id: string }>()
const router = useRouter()
const { data, loading, failed, reload } = useLoader(() => props.id, () => api.reader(props.id))
const reader = computed(() => data.value?.reader)

const region = useTemplateRef<HTMLElement>('region')
async function changed() {
  await reload({ quiet: true })
  region.value?.focus()
}

function toggleBlock() {
  const { id, name, status } = reader.value!
  const next = status === 'blocked' ? 'active' : 'blocked'
  confirm({
    title: next === 'blocked' ? `Block ${name}?` : `Unblock ${name}?`,
    content: next === 'blocked' ? 'They cannot borrow or renew until you unblock the account. Books on loan can still be returned.' : 'They can borrow and renew again.',
    okText: next === 'blocked' ? 'Block account' : 'Unblock account',
    okType: next === 'blocked' ? 'danger' : 'primary',
    onOk: async () => {
      try {
        await api.setReaderStatus(id, next)
      } catch (error) {
        message.error((error as Error).message)
        throw error
      }
      message.success(next === 'blocked' ? 'Account blocked' : 'Account unblocked')
      await reload({ quiet: true })
    },
  })
}
</script>

<template>
  <i-breadcrumb :items="[{ label: 'Readers', to: '/readers' }, { label: reader?.name ?? 'Reader' }]" />

  <LoadError v-if="failed" class="mt-4" message="The reader did not load." @retry="reload()" />
  <i-card v-if="loading" class="mt-4"><i-skeleton :rows="6" /></i-card>
  <template v-else-if="data === null">
    <!-- The title of `i-result` is a level 2 heading, so the page's level 1 heading stands beside it. -->
    <h1 class="sr-only">Reader not found</h1>
    <i-result status="404" title="No reader has this address">
      <template #extra><i-button variant="primary" @click="router.push('/readers')">Back to readers</i-button></template>
    </i-result>
  </template>
  <div v-else-if="data && reader" class="mt-2 space-y-6">
    <PageHeader :title="reader.name">
      <i-button :danger="reader.status !== 'blocked'" @click="toggleBlock">{{ reader.status === 'blocked' ? 'Unblock account' : 'Block account' }}</i-button>
      <i-button variant="primary" :disabled="Boolean(data.refusal)" @click="router.push({ path: '/lend', query: { reader: reader.id } })">Lend a book</i-button>
    </PageHeader>

    <i-alert v-if="data.refusal" variant="warning" :message="data.refusal" />

    <i-card>
      <i-descriptions class="-mb-4" :column="{ xs: 1, sm: 2, lg: 3 }">
        <i-descriptions-item label="Card">{{ reader.card }}</i-descriptions-item>
        <i-descriptions-item label="Email"><span class="wrap-anywhere">{{ reader.email }}</span></i-descriptions-item>
        <i-descriptions-item label="Member since">{{ formatDay(reader.joined) }}</i-descriptions-item>
        <i-descriptions-item label="Account"><i-tag :color="reader.status === 'blocked' ? 'error' : 'success'">{{ reader.status === 'blocked' ? 'Blocked' : 'Active' }}</i-tag></i-descriptions-item>
        <i-descriptions-item label="On loan">{{ reader.open }} of {{ LOAN_LIMIT }}</i-descriptions-item>
        <i-descriptions-item label="Overdue">{{ reader.overdue }}</i-descriptions-item>
      </i-descriptions>
    </i-card>

    <section ref="region" aria-labelledby="on-loan" tabindex="-1">
      <h2 id="on-loan" class="text-base font-semibold">On loan</h2>
      <LoansTable class="mt-3" :rows="data.open" @changed="changed">
        <template #empty><i-empty simple title="No books on loan" /></template>
      </LoansTable>
    </section>

    <section aria-labelledby="history">
      <h2 id="history" class="text-base font-semibold">Borrowing history</h2>
      <LoansTable class="mt-3" :rows="data.history" returned-view>
        <template #empty><i-empty simple title="No returns yet" /></template>
      </LoansTable>
    </section>
  </div>
</template>
