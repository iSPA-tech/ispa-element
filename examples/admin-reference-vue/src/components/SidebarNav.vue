<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import { BoxIcon, HomeIcon } from '../icons'

defineEmits<{ navigate: [] }>()
const route = useRoute()
const links = [
  { to: '/', label: 'Dashboard', icon: HomeIcon },
  { to: '/products', label: 'Products', icon: BoxIcon },
]
const isCurrent = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to))
</script>

<template>
  <nav aria-label="Main" class="flex flex-1 flex-col">
    <ul role="list" class="-mx-2 space-y-1">
      <li v-for="link in links" :key="link.to">
        <RouterLink
          :to="link.to"
          :aria-current="isCurrent(link.to) ? 'page' : undefined"
          class="group flex gap-x-3 rounded-md p-2 text-sm/6 font-semibold"
          :class="isCurrent(link.to) ? 'bg-surface-hover text-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'"
          @click="$emit('navigate')"
        >
          <component :is="link.icon" />
          {{ link.label }}
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
