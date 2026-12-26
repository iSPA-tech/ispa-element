<!--
  What it does: A table of contents for a long page, real links to its headings with the one being read marked as you scroll.
  How to use it: props items, title, modelValue, layout, sticky; slots none; events update:modelValue.
  Footprint: fluid, height one line for each item; the marker never changes it.
  Needs: none.
  Docs: https://element.ispa.tech/components/toc
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { goToHeading, observeHeadings, prefersReducedMotion, scrollChipIntoStrip, STRIP_FADE, watchStripFade } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IToc' })

type Item = { id: string; label: string; level?: 2 | 3 }

const props = defineProps({
  /** The headings: `{ id, label, level? }`, `level` 2 (default) or 3. */
  items: { type: Array as () => Item[], default: () => [] },
  /** Name of the navigation. Falls back to the string `ispa.toc.title`. */
  title: { type: String, default: '' },
  /** The id of the heading being read. Works with `v-model`. */
  modelValue: { type: String, default: null },
  /** `list` (a column with a marker) or `chips` (one scrollable row of links). */
  layout: { type: String, default: 'list' },
  /** With `chips`: the row sticks to the top of the window. Give the headings `scroll-mt-*` so they stop below it. */
  sticky: { type: Boolean, default: false },
})
const emit = defineEmits<{ (e: 'update:modelValue', id: string | null): void }>()

const config = useIspaConfig()
const listId = `toc-${useId()}`
const open = ref(false)
const active = ref<string | null>(props.modelValue)
const list = computed(() => (Array.isArray(props.items) ? props.items.filter((item) => item && typeof item.id === 'string') : []))
const chips = computed(() => props.layout === 'chips')
const strip = ref<HTMLElement | null>(null)
const name = computed(() => props.title || config.t('ispa.toc.title', 'On this page'))
let stop: (() => void) | null = null

function set(id: string | null) {
  if (id === active.value) return
  active.value = id
  emit('update:modelValue', id)
}
function watchHeadings() {
  stop?.()
  stop = list.value.length ? observeHeadings(list.value.map((item) => item.id), set) : null
}
onMounted(watchHeadings)
// The row has no scrollbar: the fade says there is more.
let fade: ReturnType<typeof watchStripFade> | null = null
watch(
  [strip, list],
  ([row], [before]) => {
    if (row !== before) {
      fade?.stop()
      fade = row ? watchStripFade(row) : null
    }
    fade?.update()
  },
  { flush: 'post' },
)
onBeforeUnmount(() => fade?.stop())
watch(() => list.value.map((item) => item.id).join('\n'), watchHeadings)
watch(
  () => props.modelValue,
  (value) => {
    if (value !== active.value) active.value = value
  },
)
onBeforeUnmount(() => stop?.())

// The chip being read is brought into view inside the row; the page itself is not scrolled.
function showActiveChip() {
  const row = strip.value
  const chip = row?.querySelector<HTMLElement>('[aria-current="location"]')
  if (row && chip) scrollChipIntoStrip(row, chip, prefersReducedMotion() ? 'auto' : 'smooth')
}
watch(active, () => chips.value && nextTick(showActiveChip))

function go(event: MouseEvent, id: string) {
  if (!goToHeading(event, id)) return
  set(id)
  open.value = false
}
</script>

<template>
  <nav v-if="list.length" class="i-toc text-sm" :class="chips && sticky ? 'sticky top-[calc(var(--ispa-banner-top,0px)+var(--ispa-header-offset,0px))] z-(--z-sticky) border-b border-border bg-surface py-2' : undefined" :aria-label="name" :data-layout="layout === 'chips' ? 'chips' : undefined">
    <div v-if="chips" ref="strip" data-part="list" class="relative overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" :class="STRIP_FADE">
      <ol class="m-0 flex list-none gap-2 p-0 sm:pointer-fine:flex-wrap">
        <li v-for="item in list" :key="item.id" class="shrink-0">
          <a
            :href="`#${item.id}`"
            data-part="link"
            class="inline-flex items-center rounded-full px-3 py-1.5 whitespace-nowrap text-ink-muted inset-ring inset-ring-border hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus aria-[current=location]:bg-primary-soft aria-[current=location]:font-medium aria-[current=location]:text-primary-ink aria-[current=location]:inset-ring-primary-mark transition-none expressive:transition-colors expressive:duration-fast"
            :aria-current="active === item.id ? 'location' : undefined"
            @click="go($event, item.id)"
          >{{ item.label }}</a>
        </li>
      </ol>
    </div>
    <template v-else>
    <button
      type="button"
      class="flex w-full items-center justify-between rounded-md px-3 py-2 font-medium text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:hidden"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="listId"
      @click="open = !open"
    >
      {{ name }}
      <svg class="size-4 transition-transform" :class="open ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
    </button>
    <div :id="listId" data-part="list" class="mt-3 lg:mt-0" :class="open ? 'block' : 'hidden lg:block'">
      <p class="mb-2 hidden font-semibold text-ink lg:block" data-part="title">{{ name }}</p>
      <ol class="m-0 list-none border-l border-border p-0">
        <li v-for="item in list" :key="item.id">
          <a
            :href="`#${item.id}`"
            data-part="link"
            class="-ml-px block border-l-2 border-transparent py-1 text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=location]:border-primary-mark aria-[current=location]:font-medium aria-[current=location]:text-ink expressive:transition-colors expressive:duration-fast"
            :class="item.level === 3 ? 'pl-6' : 'pl-3'"
            :aria-current="active === item.id ? 'location' : undefined"
            @click="go($event, item.id)"
          >{{ item.label }}</a>
        </li>
      </ol>
    </div>
    </template>
  </nav>
</template>
