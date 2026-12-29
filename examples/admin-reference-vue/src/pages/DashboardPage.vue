<script setup lang="ts">
import { IButton, ICard, IEmpty, IResult, ISkeleton, IStatStrip, IStatTile, ITimeline, ITimelineItem } from '@ispa-tech/element-vue'
import { api } from '../api'
import { formatDate, LOW_STOCK, type Activity } from '../domain'
import { useLoader } from '../use-loader'

const { data, loading, failed, reload } = useLoader(() => '', () => api.dashboard())
const COLORS: Record<Activity['kind'], string> = { created: 'green', updated: 'blue', deleted: 'red' }
</script>

<template>
  <h1 class="text-2xl font-semibold">Dashboard</h1>

  <div class="mt-6">
    <ICard v-if="loading"><i-skeleton :lines="6" /></ICard>
    <i-result v-else-if="failed || !data" status="error" title="The dashboard did not load" sub-title="Check the connection and try again.">
      <template #extra>
        <i-button variant="primary" @click="reload()">Retry</i-button>
      </template>
    </i-result>
    <div v-else class="space-y-6">
      <i-stat-strip :cols="4">
        <i-stat-tile label="Products" :value="data.total" />
        <i-stat-tile label="Active products" :value="data.active" />
        <i-stat-tile :label="`Low stock (under ${LOW_STOCK})`" :value="data.lowStock" :tone="data.lowStock ? 'warning' : 'default'" />
        <i-stat-tile label="Stock value" :value="data.stockValue" format="currency" currency="USD" :compact="false" />
      </i-stat-strip>

      <i-card>
        <template #title><h2 class="text-base font-semibold">Recent activity</h2></template>
        <i-empty v-if="!data.activity.length" title="No activity yet" description="Changes to products appear here." />
        <i-timeline v-else aria-label="Recent activity">
          <i-timeline-item v-for="item in data.activity" :key="item.id" :color="COLORS[item.kind]">
            <p>{{ item.text }}</p>
            <p class="text-sm text-ink-muted">{{ formatDate(item.at) }}</p>
          </i-timeline-item>
        </i-timeline>
      </i-card>
    </div>
  </div>
</template>
