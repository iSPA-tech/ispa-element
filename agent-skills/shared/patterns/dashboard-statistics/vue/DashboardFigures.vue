<script setup lang="ts">
// Figures that each load, fail and retry on their own, and open the list they count.
import { IButton, IStatTile } from '@ispa-tech/element-vue'
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

type Figure = { key: string; label: string; href: string; load: (signal: AbortSignal) => Promise<number> }

const props = defineProps<{ figures: Figure[] }>()

const found = reactive<Record<string, { state: 'loading' | 'failed' | 'ready'; value: number }>>(
  Object.fromEntries(props.figures.map((f) => [f.key, { state: 'loading', value: 0 }])),
)
const root = ref<HTMLElement>()
const controller = new AbortController()

async function load(figure: Figure) {
  found[figure.key] = { state: 'loading', value: 0 }
  try {
    found[figure.key] = { state: 'ready', value: await figure.load(controller.signal) }
  } catch {
    found[figure.key] = { state: 'failed', value: 0 }
  }
}

async function retry(figure: Figure) {
  await load(figure)
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-figure="${figure.key}"] :is(a, button)`)?.focus()
}

onMounted(() => props.figures.forEach(load))
onBeforeUnmount(() => controller.abort())
</script>

<template>
  <section class="flex flex-col gap-3">
    <h1 class="text-lg font-semibold">Overview</h1>
    <ul ref="root" class="grid gap-3 sm:grid-cols-2">
      <li v-for="figure in figures" :key="figure.key" :data-figure="figure.key" class="grid min-w-0">
        <div v-if="found[figure.key].state === 'failed'" class="flex flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-sm">
          <p class="text-ink-muted">{{ figure.label }}</p>
          <p role="alert" class="text-danger-ink">This figure did not load.</p>
          <IButton size="sm" :aria-label="`Retry ${figure.label}`" @click="retry(figure)">Retry</IButton>
        </div>
        <IStatTile
          v-else
          :label="figure.label"
          :value="found[figure.key].value"
          :to="figure.href"
          :loading="found[figure.key].state === 'loading'"
          :compact="false"
        />
      </li>
    </ul>
  </section>
</template>
