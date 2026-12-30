<!-- Application shell, ported from Tailwind Plus "Sidebar with header". -->
<script setup lang="ts">
import { IAlert, IButton, IConfirm, IDrawer, IThemeSwitch, IToast } from '@ispa-tech/element-vue'
import { ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { api } from './api'
import SidebarContent from './components/SidebarContent.vue'
import { useDemoReset } from './use-demo-reset'
import { MenuIcon } from './icons'

const route = useRoute()
const menuOpen = ref(false)
watch(() => route.path, () => (menuOpen.value = false))

/** Changes when the demo data or the simulated server changes, so the screen loads again. */
const generation = ref(0)
const recovered = ref(api.takeRecovered())
const reset = useDemoReset(() => generation.value++)
</script>

<template>
  <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-60 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>

  <i-drawer v-model="menuOpen" placement="left" title="Library Desk" :width="288">
    <SidebarContent class="h-full" @navigate="menuOpen = false" @changed="(generation++), (menuOpen = false)" />
  </i-drawer>

  <aside aria-label="Sidebar" class="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
    <div class="flex grow flex-col overflow-y-auto border-r border-border bg-surface px-4 pb-4">
      <div class="flex h-16 shrink-0 items-center justify-between gap-2 px-2">
        <p class="text-base font-semibold">Library Desk</p>
        <i-theme-switch variant="toggle" />
      </div>
      <SidebarContent class="grow" @changed="generation++" />
    </div>
  </aside>

  <div class="lg:pl-64">
    <header class="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-3 border-b border-border bg-surface px-4 sm:px-6 lg:hidden">
      <i-button variant="text" :icon="MenuIcon" aria-label="Open menu" @click="menuOpen = true" />
      <p class="font-semibold">Library Desk</p>
      <div class="flex flex-1 justify-end">
        <i-theme-switch variant="toggle" />
      </div>
    </header>

    <main id="main" tabindex="-1" class="py-6 outline-none lg:py-8">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <i-alert v-if="recovered" variant="warning" dismissible class="mb-4" message="The saved data was damaged and has been replaced with the demo data." @close="recovered = false" />
        <i-alert v-if="!api.persistent" variant="warning" class="mb-4" message="Changes are not kept: this browser does not allow storage." />
        <RouterView :key="`${route.path}:${generation}`" />
      </div>
    </main>
        <footer class="mx-auto mb-6 max-w-6xl px-4 sm:px-6 lg:px-8"><div class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm text-ink-muted">
          <p>Demonstration with invented data. Nothing leaves this browser.</p>
          <!-- A wide screen has the button in the sidebar; on a phone it would be behind the menu. -->
          <i-button class="lg:hidden" size="sm" @click="reset">Reset demo data</i-button>
        </div></footer>
  </div>

  <i-toast />
  <i-confirm />
</template>
