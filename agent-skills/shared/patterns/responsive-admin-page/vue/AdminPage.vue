<script setup lang="ts">
// The frame of an admin page: a side menu that folds away (a drawer on narrow screens), breadcrumb, page heading with its actions,
// a skip link and focus on the heading after a choice.
import { IBreadcrumb, IButton, IDrawer } from '@ispa-tech/element-vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

/** `actions` are the buttons of the page, the first one primary. */
type Item = { key: string; label: string; href: string; actions?: string[] }

const props = withDefaults(defineProps<{ items: Item[]; start: string; appName?: string }>(), { appName: 'Acme Admin' })
const emit = defineEmits<{ action: [page: string, action: string] }>()

const current = ref(props.start)
const open = ref(false)
const content = ref<HTMLElement>()
const heading = ref<HTMLElement>()
let chosen = false
const page = computed(() => props.items.find((i) => i.key === current.value) ?? props.items[0]!)
/** Home, then this page. Deeper pages add their parents here. */
const trail = computed(() => {
  const home = props.items[0]!
  return page.value === home ? [{ label: home.label }] : [{ label: home.label, href: home.href }, { label: page.value.label }]
})
// Remembered on this device. A private window can refuse storage: the menu then starts open.
const KEY = 'admin-sidebar'
const collapsed = ref(false)
try {
  collapsed.value = localStorage.getItem(KEY) === 'closed'
} catch {}
function fold() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem(KEY, collapsed.value ? 'closed' : 'open')
  } catch {}
}
const link =
  'block rounded-md px-3 py-2 text-sm text-ink hover:bg-surface-hover aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold'

function choose(item: Item) {
  current.value = item.key
  if (!open.value) return heading.value?.focus()
  chosen = true
  open.value = false
}
/** A crumb is an ordinary link: keep the current page in step with it. */
function followed(event: MouseEvent) {
  const href = (event.target as Element).closest('a')?.getAttribute('href')
  const item = props.items.find((i) => i.href === href)
  if (item) choose(item)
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
      <span class="hidden lg:block">
        <IButton :aria-expanded="!collapsed" aria-controls="sidebar" @click="fold">{{ collapsed ? 'Expand sidebar' : 'Collapse sidebar' }}</IButton>
      </span>
      <span class="font-semibold">{{ appName }}</span>
    </header>
    <div class="flex">
      <nav id="sidebar" aria-label="Main" :hidden="collapsed" class="hidden w-56 shrink-0 border-e border-border p-3 lg:block">
        <ul class="flex flex-col gap-1">
          <li v-for="item in items" :key="item.key">
            <a :href="item.href" :class="link" :aria-current="item.key === current ? 'page' : undefined" @click="choose(item)">{{ item.label }}</a>
          </li>
        </ul>
      </nav>
      <main id="content" ref="content" tabindex="-1" class="min-w-0 flex-1 p-4">
        <div v-if="trail.length > 1" class="mb-2" @click="followed"><IBreadcrumb :items="trail" /></div>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h1 ref="heading" tabindex="-1" class="rounded-md text-xl font-semibold">{{ page.label }}</h1>
          <div v-if="page.actions?.length" role="group" aria-label="Page actions" class="flex flex-wrap gap-2">
            <IButton v-for="(action, i) in page.actions" :key="action" :variant="i ? 'default' : 'primary'" @click="emit('action', page.key, action)">
              {{ action }}
            </IButton>
          </div>
        </div>
        <div class="mt-4">
          <slot :page="page">
            <p class="text-sm text-ink-muted">The content of {{ page.label }} goes here.</p>
          </slot>
        </div>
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
