<script setup lang="ts">
// The frame of an admin page: a side menu that becomes a drawer on narrow screens, a skip link and a focused heading.
import { IButton, IDrawer } from '@ispa-tech/element-vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

type Item = { key: string; label: string; href: string }

const props = defineProps<{ items: Item[]; start: string }>()

const current = ref(props.start)
const open = ref(false)
const content = ref<HTMLElement>()
const heading = ref<HTMLElement>()
let chosen = false
const title = computed(() => props.items.find((i) => i.key === current.value)?.label)
const link =
  'block rounded-md px-3 py-2 text-sm text-ink hover:bg-surface-hover aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold'

function choose(item: Item) {
  current.value = item.key
  if (!open.value) return heading.value?.focus()
  chosen = true
  open.value = false
}
/** After the drawer has given the focus back, so that the heading keeps it. */
function drawerChanged(shown: boolean) {
  if (!shown && chosen) {
    chosen = false
    heading.value?.focus()
  }
}

let wide: MediaQueryList | undefined
const widened = () => wide?.matches && (open.value = false)
onMounted(() => {
  wide = window.matchMedia('(min-width: 64rem)')
  wide.addEventListener('change', widened)
})
onBeforeUnmount(() => wide?.removeEventListener('change', widened))
</script>

<template>
  <div class="min-h-dvh bg-bg text-ink">
    <a
      href="#content"
      class="sr-only rounded-md bg-surface focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-10 focus:px-3 focus:py-2"
      @click.prevent="content?.focus()"
    >
      Skip to content
    </a>
    <header class="flex items-center gap-3 border-b border-border bg-surface p-3">
      <IButton class="lg:hidden" :aria-expanded="open" @click="open = true">Menu</IButton>
      <span class="font-semibold">Acme Admin</span>
    </header>
    <div class="flex">
      <nav aria-label="Main" class="hidden w-60 shrink-0 border-e border-border p-3 lg:block">
        <ul class="flex flex-col gap-1">
          <li v-for="item in items" :key="item.key">
            <a :href="item.href" :class="link" :aria-current="item.key === current ? 'page' : undefined" @click="choose(item)">{{ item.label }}</a>
          </li>
        </ul>
      </nav>
      <main id="content" ref="content" tabindex="-1" class="min-w-0 flex-1 p-4">
        <h1 ref="heading" tabindex="-1" class="rounded-md text-xl font-semibold">{{ title }}</h1>
        <p class="mt-2 text-sm text-ink-muted">The content of {{ title }} goes here.</p>
      </main>
    </div>
    <IDrawer v-model="open" title="Menu" placement="left" width="min(18rem, 85vw)" destroy-on-close @after-open-change="drawerChanged">
      <nav aria-label="Main">
        <ul class="flex flex-col gap-1">
          <li v-for="item in items" :key="item.key">
            <a :href="item.href" :class="link" :aria-current="item.key === current ? 'page' : undefined" @click="choose(item)">{{ item.label }}</a>
          </li>
        </ul>
      </nav>
    </IDrawer>
  </div>
</template>
