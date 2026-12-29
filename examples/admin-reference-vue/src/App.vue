<!-- Application shell, ported from Tailwind Plus "Sidebar with header". -->
<script setup lang="ts">
import { IButton, IConfirm, IDrawer, ISelect, IThemeSwitch, IToast } from '@ispa-tech/element-vue'
import { ref, shallowRef, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { api } from './api'
import SidebarNav from './components/SidebarNav.vue'
import { SIMULATE_LABELS, type SimulateMode } from './domain'
import { MenuIcon } from './icons'

const route = useRoute()
const menuOpen = ref(false)
watch(() => route.path, () => (menuOpen.value = false))

const mode = shallowRef(api.mode)
api.subscribe((next) => (mode.value = next))
const modeOptions = (Object.keys(SIMULATE_LABELS) as SimulateMode[]).map((value) => ({ value, label: SIMULATE_LABELS[value] }))
</script>

<template>
  <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-60 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>

  <i-drawer v-model="menuOpen" placement="left" title="Element Admin" :width="288">
    <SidebarNav @navigate="menuOpen = false" />
  </i-drawer>

  <aside aria-label="Sidebar" class="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
    <div class="flex grow flex-col gap-y-5 overflow-y-auto border-r border-border bg-surface px-6 pb-4">
      <p class="flex h-16 shrink-0 items-center text-base font-semibold">Element Admin</p>
      <SidebarNav />
    </div>
  </aside>

  <div class="lg:pl-72">
    <header class="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-surface px-4 shadow-xs sm:gap-x-6 sm:px-6 lg:px-8">
      <i-button class="lg:hidden" variant="text" :icon="MenuIcon" aria-label="Open menu" @click="menuOpen = true" />
      <div aria-hidden="true" class="h-6 w-px bg-border lg:hidden" />
      <div class="flex flex-1 items-center justify-end gap-x-3">
        <i-select class="w-40 sm:w-48" aria-label="Simulate" :model-value="mode" :options="modeOptions" @update:model-value="api.setMode($event as SimulateMode)" />
        <i-theme-switch variant="toggle" />
      </div>
    </header>

    <main id="main" tabindex="-1" class="py-6 lg:py-10">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RouterView :key="route.path" />
      </div>
    </main>
  </div>

  <i-toast />
  <i-confirm />
</template>
