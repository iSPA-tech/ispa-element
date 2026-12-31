<!-- What needs doing today. Every figure leads to the list behind it. -->
<script setup lang="ts">
import { IButton, ICard, IEmpty, ISkeleton, IStatStrip, IStatTile, ITimeline, ITimelineItem } from '@ispa-tech/element-vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import LoadError from '../components/LoadError.vue'
import LoansTable from '../components/LoansTable.vue'
import PageHeader from '../components/PageHeader.vue'
import { formatMoment } from '../domain/dates'
import { LendIcon } from '../icons'
import { useLoader } from '../use-loader'

const router = useRouter()
const { data, loading, failed, reload } = useLoader(() => '', () => api.dashboard())

const SHOWN = 6
const attention = computed(() => [...(data.value?.overdue ?? []), ...(data.value?.dueToday ?? [])])
</script>

<template>
  <PageHeader title="Today" note="The lending desk of a small library. This is a demonstration with invented data.">
    <i-button @click="router.push('/loans')">Take a return</i-button>
    <i-button variant="primary" :icon="LendIcon" @click="router.push('/lend')">Lend a book</i-button>
  </PageHeader>

  <LoadError v-if="failed" class="mt-6" message="Today’s figures did not load." @retry="reload()" />
  <div v-if="loading" class="mt-6 space-y-6">
    <i-card><i-skeleton :rows="1" /></i-card>
    <i-card><i-skeleton :rows="12" silent /></i-card>
  </div>
  <div v-else-if="data" class="mt-6 space-y-6">
    <i-stat-strip :cols="4">
      <i-stat-tile label="Overdue" :value="data.overdue.length" :tone="data.overdue.length ? 'danger' : 'default'" to="/loans?view=overdue" />
      <i-stat-tile label="Due today" :value="data.dueToday.length" to="/loans?view=due-today" />
      <i-stat-tile label="On loan" :value="data.onLoan" to="/loans" />
      <i-stat-tile label="Titles" :value="data.titles" to="/books" />
    </i-stat-strip>

    <section aria-labelledby="attention">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="attention" class="text-base font-semibold">Overdue and due today</h2>
        <p v-if="attention.length > SHOWN" class="flex flex-wrap gap-x-4 text-sm">
          <RouterLink v-if="data.overdue.length > SHOWN" to="/loans?view=overdue" class="underline underline-offset-2">All {{ data.overdue.length }} overdue loans</RouterLink>
          <RouterLink v-if="data.dueToday.length" to="/loans?view=due-today" class="underline underline-offset-2">All {{ data.dueToday.length }} loans due today</RouterLink>
        </p>
      </div>
      <LoansTable class="mt-3" :rows="attention.slice(0, SHOWN)" @changed="reload({ quiet: true })">
        <template #empty><i-empty title="Nothing is late" description="No loan is overdue or due today." /></template>
      </LoansTable>
    </section>

    <i-card>
      <template #title><h2 class="text-base font-semibold">Recent activity</h2></template>
      <i-empty v-if="!data.activity.length" title="No activity yet" description="Loans and returns appear here." />
      <i-timeline v-else aria-label="Recent activity">
        <i-timeline-item v-for="item in data.activity" :key="item.id">
          <p class="wrap-anywhere">{{ item.text }}</p>
          <p class="text-sm text-ink-muted">{{ formatMoment(item.at) }}</p>
        </i-timeline-item>
      </i-timeline>
    </i-card>
  </div>
</template>
