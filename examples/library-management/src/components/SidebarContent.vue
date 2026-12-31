<script setup lang="ts">
import { IButton, ISelect, confirm } from '@ispa-tech/element-vue'
import { ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { api } from '../api'
import AboutLinks from './AboutLinks.vue'
import { SIMULATE_LABELS, type SimulateMode } from '../data/api'
import { BookIcon, LendIcon, LoansIcon, ReadersIcon, TodayIcon } from '../icons'
import { done } from '../notify'
import { useDemoReset } from '../use-demo-reset'

const emit = defineEmits<{ navigate: []; changed: [] }>()
const route = useRoute()
const links = [
  { to: '/', label: 'Today', icon: TodayIcon },
  { to: '/lend', label: 'Lend a book', icon: LendIcon },
  { to: '/loans', label: 'Loans and returns', icon: LoansIcon },
  { to: '/books', label: 'Books', icon: BookIcon },
  { to: '/readers', label: 'Readers', icon: ReadersIcon },
]
const isCurrent = (to: string) => (to === '/' ? route.path === '/' : route.path === to || route.path.startsWith(`${to}/`))

const mode = ref(api.mode)
const modes = (Object.keys(SIMULATE_LABELS) as SimulateMode[]).map((value) => ({ value, label: SIMULATE_LABELS[value] }))
function simulate(next: unknown) {
  mode.value = next as SimulateMode
  api.setMode(mode.value)
  emit('changed')
}
function empty() {
  confirm({
    title: 'Empty the library?',
    content: 'Every book and loan is removed. Readers stay. Reset demo data brings the starting data back.',
    okText: 'Empty',
    okType: 'danger',
    onOk: () => {
      api.empty()
      done('Library emptied')
      emit('changed')
    },
  })
}
const reset = useDemoReset(() => emit('changed'))
</script>

<template>
  <div class="flex flex-col gap-6">
    <nav aria-label="Main">
      <ul role="list" class="space-y-1">
        <li v-for="link in links" :key="link.to">
          <RouterLink
            :to="link.to"
            :aria-current="isCurrent(link.to) ? 'page' : undefined"
            class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium"
            :class="isCurrent(link.to) ? 'bg-primary-soft text-primary-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'"
            @click="$emit('navigate')"
          >
            <component :is="link.icon" />
            {{ link.label }}
          </RouterLink>
        </li>
      </ul>
    </nav>

    <section aria-label="Demo tools" class="mt-auto space-y-2 border-t border-border px-2 pt-4">
      <p class="text-xs font-semibold text-ink-muted">Demo tools</p>
      <i-select class="w-full" aria-label="Simulated server" :model-value="mode" :options="modes" @update:model-value="simulate" />
      <i-button block @click="empty">Empty the library</i-button>
      <i-button block @click="reset">Reset demo data</i-button>
    </section>
    <AboutLinks class="px-2" />
  </div>
</template>
