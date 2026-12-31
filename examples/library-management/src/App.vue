<!-- The frame of every screen: navigation at the side, or behind a menu button on a small screen. -->
<script setup lang="ts">
import { IAlert, IButton, IConfirm, IDrawer, IThemeSwitch, IToast } from '@ispa-tech/element-vue'
import { ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { api } from './api'
import AboutLinks from './components/AboutLinks.vue'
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
  <a href="#main" class="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>

  <i-drawer v-model="menuOpen" placement="left" title="Library Desk" :width="288">
    <SidebarContent class="h-full" @navigate="menuOpen = false" @changed="(generation++), (menuOpen = false)" />
  </i-drawer>

  <div class="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
    <aside aria-label="Sidebar" class="sticky top-0 h-dvh space-y-4 overflow-y-auto border-r border-border bg-surface p-4 max-lg:hidden lg:flex lg:flex-col">
      <div class="flex items-center justify-between pl-3">
        <p class="font-semibold">Library Desk</p>
        <i-theme-switch variant="toggle" />
      </div>
      <SidebarContent class="flex-1" @changed="generation++" />
    </aside>

    <div>
      <header class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface px-2 sm:px-4 lg:hidden">
        <i-button variant="text" :icon="MenuIcon" aria-label="Open menu" @click="menuOpen = true" />
        <p class="mr-auto font-semibold">Library Desk</p>
        <i-theme-switch variant="toggle" />
      </header>

      <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <main id="main" tabindex="-1" class="outline-none">
          <i-alert v-if="recovered" variant="warning" dismissible class="mb-4" message="The saved data was damaged and has been replaced with the demo data." @close="recovered = false" />
          <i-alert v-if="!api.persistent" variant="warning" class="mb-4" message="Changes are not kept: this browser does not allow storage." />
          <RouterView :key="`${route.path}:${generation}`" />
        </main>

        <footer class="mt-8 space-y-3 border-t border-border pt-4 text-sm text-ink-muted">
          <p>Demonstration with invented data. Nothing leaves this browser.</p>
          <!-- A wide screen has these in the sidebar; on a phone they would be behind the menu. -->
          <div class="flex flex-wrap items-center gap-x-4 gap-y-3 lg:hidden">
            <i-button size="sm" class="min-h-9" @click="reset">Reset demo data</i-button>
            <AboutLinks />
          </div>
        </footer>
      </div>
    </div>
  </div>

  <i-toast />
  <i-confirm />
</template>
