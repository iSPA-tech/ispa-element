<!--
  What it does: Page numbers with previous and next buttons, an optional page size select and an optional total text.
  How to use it: props modelValue, pageSize, total, size, showSizeChanger, pageSizeOptions, keepOnResize, showLessItems, simple, showTotal, disabled; slots none; events update:modelValue, update:pageSize, change, showSizeChange.
  Footprint: fluid, height 32px base, 24px xs (32px on a touch device).
  Needs: select, select-option.
  Docs: https://element.ispa.tech/components/pagination
-->
<script setup lang="ts">
import { PAGE_BOX as BOX, PAGE_SIZE, pageAfterResize, pageCount, pageRange, pageWindow, isImeKey } from '@ispa-tech/element-core'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch, type PropType } from 'vue'
import { useExpressiveMotion } from '../composables/expressive'
import { useIspaConfig } from '../config'
import { NATIVE_CONTROL_RESET } from '../control-size'
import ISelect from './i-select.vue'

defineOptions({ name: 'IPagination' })

const props = defineProps({
  /** The page, from 1 (`v-model:current`). Left out, the component keeps the page itself. */
  modelValue: { type: Number, default: undefined },
  /** Items on a page (`v-model:page-size`). */
  pageSize: { type: Number, default: 10 },
  total: { type: Number, default: 0 },
  /** `xs` is the 0.x small. */
  size: { type: String as PropType<'base' | 'xs'>, default: 'base' },
  /** The page size select. Left out, it shows when there are more than 50 items. */
  showSizeChanger: { type: Boolean, default: undefined },
  pageSizeOptions: { type: Array as PropType<Array<string | number>>, default: () => ['10', '20', '50', '100'] },
  /** What stays after a new page size: `item`, the first item on screen, or `page`, the number of the page while it exists. */
  keepOnResize: { type: String as PropType<'item' | 'page'>, default: 'item' },
  /** One page less on each side of the current page, and jumps of three pages. */
  showLessItems: { type: Boolean, default: false },
  /** Previous, a page input and next, nothing else. */
  simple: { type: Boolean, default: false },
  /** The text before the pages, from the total and the first and last item number of the page. */
  showTotal: { type: Function as PropType<(total: number, range: [number, number]) => string>, default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'update:pageSize', 'change', 'showSizeChange'])
const config = useIspaConfig()
const t = (key: string, fallback: string) => config.t(`ispa.pagination.${key}`, fallback)
const instance = getCurrentInstance()
// A page size the page gives stays the page's: it changes when the page changes it.
const sizeIsGiven = () => {
  const given = instance?.vnode.props ?? {}
  return 'pageSize' in given || 'page-size' in given
}

const innerPage = ref(1)
const innerSize = ref(props.pageSize)
watch(() => props.pageSize, (value) => (innerSize.value = value))
const size = computed(() => innerSize.value)
const pages = computed(() => pageCount(props.total, size.value))
// A page past the end (records were removed) shows the last page.
const current = computed(() => Math.min(Math.max(1, props.modelValue ?? innerPage.value), Math.max(1, pages.value)))
const slots = computed(() => pageWindow(current.value, pages.value, props.showLessItems))
const jump = computed(() => (props.showLessItems ? 3 : 5))
const changer = computed(() => props.showSizeChanger ?? props.total > 50)
const sizeOptions = computed(() => {
  const list = props.pageSizeOptions.map(Number)
  if (!list.includes(size.value)) list.push(size.value)
  return list.sort((a, b) => a - b).map((value) => ({ value, label: `${value} ${t('perPage', '/ page')}` }))
})
const hasPrev = computed(() => current.value > 1 && !props.disabled)
const hasNext = computed(() => current.value < pages.value && !props.disabled)
const totalText = computed(() => props.showTotal?.(props.total, pageRange(current.value, size.value, props.total)))

function go(page: number) {
  if (props.disabled || !Number.isFinite(page)) return
  const next = Math.min(Math.max(1, Math.trunc(page)), Math.max(1, pages.value))
  if (next === current.value) return
  if (props.modelValue === undefined) innerPage.value = next
  emit('update:modelValue', next)
  emit('change', next, size.value)
}
function changeSize(next: number) {
  if (props.disabled || !Number.isFinite(next) || next === size.value) return
  const before = current.value
  const page = pageAfterResize(before, size.value, next, props.total, props.keepOnResize === 'page' ? 'page' : 'item')
  if (!sizeIsGiven()) innerSize.value = next
  if (props.modelValue === undefined) innerPage.value = page
  emit('update:pageSize', next)
  if (page !== before) emit('update:modelValue', page)
  emit('showSizeChange', page, next)
  emit('change', page, next)
}

// The page input of `simple` mode.
const draft = ref(String(current.value))
watch(current, (value) => (draft.value = String(value)))
function commit() {
  if (draft.value.trim() !== '') go(Number(draft.value))
  // The field shows the page on screen, also when the typed one did not exist.
  draft.value = String(current.value)
}

// Expressive layer: a ring that slides to the current page. Not rendered without the switch (the page's own ring is
// drawn instead), so the default render is unchanged.
const nav = ref<HTMLElement | null>(null)
// Too narrow for the page buttons on one line: the simple form, so Previous and Next stay together. The room is that of
// the parent, because the nav itself shrinks with the simple form and would never grow back.
const room = ref(0)
// A touch device draws `xs` at 32px (`pointer-coarse:`), so the measure counts that size.
const coarse = ref(false)
let touch: MediaQueryList | null = null
const readTouch = () => (coarse.value = !!touch?.matches)
onMounted(() => {
  touch = window.matchMedia?.('(pointer: coarse)') ?? null
  touch?.addEventListener('change', readTouch)
  readTouch()
})
// The total takes a line of its own when it does not fit beside previous, the pages and next, so those stay on one line.
const totalAlone = ref(false)
function measureTotal() {
  const total = nav.value?.querySelector<HTMLElement>('[data-part="total"]')
  if (!total || !room.value) return void (totalAlone.value = false)
  // The width of the text itself: the entry is as wide as the line once it stands alone.
  const text = document.createRange()
  text.selectNodeContents(total)
  const row = Array.from(total.parentElement!.children as HTMLCollectionOf<HTMLElement>).filter((entry) => !['total', 'indicator', 'size-changer'].includes(entry.dataset.part ?? ''))
  const width = row.reduce((sum, entry) => sum + entry.offsetWidth + 8, text.getBoundingClientRect?.().width ?? 0)
  totalAlone.value = width > room.value
}
onUpdated(measureTotal)
let resize: ResizeObserver | null = null
onMounted(() => {
  const parent = nav.value?.parentElement
  if (!parent || typeof ResizeObserver === 'undefined') return
  resize = new ResizeObserver(() => {
    const style = getComputedStyle(parent)
    room.value = parent.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
    void nextTick(measureTotal)
  })
  resize.observe(parent)
})
onBeforeUnmount(() => {
  resize?.disconnect()
  touch?.removeEventListener('change', readTouch)
})
// Each button is 32px (24px `xs`, not on touch) with 8px between; two more for previous and next.
const step = computed(() => (props.size === 'xs' && !coarse.value ? 32 : 40))
const compact = computed(() => props.simple || (room.value > 0 && (slots.value.length + 2) * step.value - 8 > room.value))
const sliding = useExpressiveMotion(() => nav.value)
const marker = ref({ x: 0, y: 0, width: 0, height: 0 })
const ready = ref(false)
function place() {
  const list = nav.value?.firstElementChild as HTMLElement | null
  const item = sliding.value ? list?.querySelector<HTMLElement>('[aria-current="page"]') : null
  if (!item) return
  const next = { x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight }
  if (next.x !== marker.value.x || next.y !== marker.value.y || next.width !== marker.value.width || next.height !== marker.value.height) marker.value = next
  if (!ready.value) requestAnimationFrame(() => (ready.value = true))
}
onMounted(place)
onUpdated(place)
// The first render with the layer on has no indicator yet; place it once the flag has rendered.
watch(sliding, () => void nextTick(place))

const ITEM = computed(() => PAGE_SIZE[props.size === 'xs' ? 'xs' : 'base'])
const itemClass = (active: boolean) => [BOX, ITEM.value, active ? ['bg-surface text-primary-ink inset-ring', sliding.value ? 'inset-ring-transparent' : 'inset-ring-primary-mark'] : 'text-ink hover:bg-surface-hover', props.disabled ? 'cursor-not-allowed' : 'cursor-pointer']
const stepClass = (enabled: boolean) => [BOX, ITEM.value, enabled ? 'cursor-pointer text-ink hover:bg-surface-hover' : 'cursor-not-allowed text-ink-faint']
</script>

<template>
  <nav ref="nav" :aria-label="t('label', 'Pagination')" class="text-sm text-ink">
    <!-- `relative` is always on: the indicator is measured against this list, and a frame without it would measure against a far ancestor. -->
    <ul class="relative m-0 flex list-none flex-wrap items-center gap-2 p-0">
      <li v-if="sliding && !compact" class="pointer-events-none absolute left-0 top-0 h-(--h) w-(--w) translate-x-(--x) translate-y-(--y) rounded-md inset-ring inset-ring-primary-mark duration-base ease-selection" :class="ready ? 'transition-[translate]' : null" :style="{ '--x': `${marker.x}px`, '--y': `${marker.y}px`, '--w': `${marker.width}px`, '--h': `${marker.height}px` }" aria-hidden="true" data-part="indicator" />
      <li v-if="totalText !== undefined" data-part="total" :class="totalAlone ? 'basis-full' : null">{{ totalText }}</li>
      <li>
        <button type="button" data-part="prev" :class="stepClass(hasPrev)" :disabled="!hasPrev" :title="t('prev', 'Previous Page')" :aria-label="t('prev', 'Previous Page')" @click="go(current - 1)">
          <svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg>
        </button>
      </li>
      <template v-if="compact">
        <li class="inline-flex items-center gap-2" data-part="simple">
          <input
            v-model="draft"
            type="text"
            inputmode="numeric"
            size="3"
            :disabled="disabled"
            :aria-label="t('label', 'Pagination')"
            :class="[NATIVE_CONTROL_RESET, ITEM, 'w-12 rounded-md bg-surface px-[11px] text-center text-sm text-ink inset-ring inset-ring-border-strong focus:inset-ring-primary disabled:cursor-not-allowed disabled:bg-surface-sunken']"
            @keydown.enter="isImeKey($event) || commit()"
            @blur="commit"
          />
          <span>/ {{ pages }}</span>
        </li>
      </template>
      <template v-else>
        <li v-if="pages === 0">
          <button type="button" data-part="item" data-page="1" disabled :class="[...itemClass(false), 'cursor-not-allowed text-ink-faint']">1</button>
        </li>
        <template v-for="slot in slots" :key="slot">
          <li v-if="slot === 'prev'">
            <button type="button" data-part="jump-prev" :class="stepClass(!disabled)" :disabled="disabled" :title="showLessItems ? t('prev3', 'Previous 3 Pages') : t('prev5', 'Previous 5 Pages')" :aria-label="showLessItems ? t('prev3', 'Previous 3 Pages') : t('prev5', 'Previous 5 Pages')" @click="go(current - jump)">•••</button>
          </li>
          <li v-else-if="slot === 'next'">
            <button type="button" data-part="jump-next" :class="stepClass(!disabled)" :disabled="disabled" :title="showLessItems ? t('next3', 'Next 3 Pages') : t('next5', 'Next 5 Pages')" :aria-label="showLessItems ? t('next3', 'Next 3 Pages') : t('next5', 'Next 5 Pages')" @click="go(current + jump)">•••</button>
          </li>
          <li v-else>
            <button type="button" data-part="item" :data-page="slot" :class="itemClass(slot === current)" :disabled="disabled" :aria-current="slot === current ? 'page' : undefined" :title="String(slot)" @click="go(slot)">{{ slot }}</button>
          </li>
        </template>
      </template>
      <li>
        <button type="button" data-part="next" :class="stepClass(hasNext)" :disabled="!hasNext" :title="t('next', 'Next Page')" :aria-label="t('next', 'Next Page')" @click="go(current + 1)">
          <svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4 6 6-6 6" /></svg>
        </button>
      </li>
      <li v-if="changer" data-part="size-changer">
        <ISelect :class="['w-28', props.size === 'xs' ? 'pointer-coarse:min-h-8' : null]" :model-value="size" :options="sizeOptions" :size="props.size" :disabled="disabled" :aria-label="t('pageSize', 'Page size')" @update:model-value="changeSize(Number($event))" />
      </li>
    </ul>
  </nav>
</template>
