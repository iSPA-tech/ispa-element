<!-- The frame of every screen: navigation at the side, or behind a menu button on a small screen. -->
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
  <a href="#main" class="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>

  <i-drawer v-model="menuOpen" placement="left" title="Element Admin" :width="288">
    <SidebarNav @navigate="menuOpen = false" />
  </i-drawer>

  <div class="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
    <aside aria-label="Sidebar" class="sticky top-0 h-dvh space-y-4 overflow-y-auto border-r border-border bg-surface p-4 max-lg:hidden">
      <p class="px-3 py-2 font-semibold">Element Admin</p>
      <SidebarNav />
    </aside>

    <div>
      <header class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface px-2 sm:px-4 lg:px-8">
        <i-button class="lg:hidden" variant="text" :icon="MenuIcon" aria-label="Open menu" @click="menuOpen = true" />
        <i-select class="ml-auto w-40 sm:w-48" aria-label="Simulate" :model-value="mode" :options="modeOptions" @update:model-value="api.setMode($event as SimulateMode)" />
        <i-theme-switch variant="toggle" />
      </header>

      <main id="main" tabindex="-1" class="mx-auto max-w-6xl px-4 py-6 outline-none sm:px-6 lg:px-8">
        <RouterView :key="route.path" />
      </main>
    </div>
  </div>

  <i-toast />
  <i-confirm />
</template>
