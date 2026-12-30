<!--
  What it does: A list whose items the visitor reorders with a handle, from the keyboard or with a pointer, with each step announced to screen readers.
  How to use it: props modelValue, itemKey, itemLabel, disabled, name; slots item; events update:modelValue, change.
  Footprint: fluid, height one row for each item; a line of help is added under the list while an item is held.
  Needs: none.
  Docs: https://element.ispa.tech/components/sortable-list
-->
<script setup lang="ts">
import { moveItem, sortableIdle, sortableKeys, startPointerSort, type SortableNote, type SortableState } from '@ispa-tech/element-core'
import { computed, nextTick, ref, toRaw, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ISortableList' })

type Row = Record<string, unknown>

const props = defineProps({
  /** The list. The component never changes it: it emits the new array when an item is dropped. */
  modelValue: { type: Array as PropType<Row[] | null>, default: () => [] },
  /** The field that identifies an item. */
  itemKey: { type: String, default: 'id' },
  /** The field with the text read out in announcements, or a function that returns it. */
  itemLabel: { type: [String, Function] as PropType<string | ((item: Row) => string)>, default: 'label' },
  disabled: { type: Boolean, default: false },
  /** Blade only: the name of the hidden inputs. The Vue adapter has no form to post. */
  name: { type: String, default: '' },
})

const emit = defineEmits<{
  'update:modelValue': [value: Row[]]
  change: [payload: { from: number; to: number; item: Row }]
}>()

const config = useIspaConfig()
const uid = useId()
const root = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)
const order = ref<Row[]>([...(props.modelValue ?? [])])
const state = ref<SortableState>(sortableIdle())
const live = ref('')
const dragging = ref(false)

// The list of the page replaces the working order, also when the page changed it in place. While an item is in the hand it waits for the drop.
let waiting: Row[] | null = null
watch(
  () => [...(props.modelValue ?? [])],
  (value) => {
    if (state.value.held || dragging.value) waiting = value
    else order.value = value
  },
)
/** The move is over: the rows of the page that waited, in the order of the move, or as they are when it was cancelled. */
function takeWaiting(moved: boolean) {
  if (!waiting) return
  const page = waiting
  waiting = null
  if (!moved) return void (order.value = page)
  const rows = new Map(page.map((row) => [identity(row), row]))
  const known = new Set(order.value.map(identity))
  const next = order.value.filter((row) => rows.has(identity(row))).map((row) => rows.get(identity(row))!)
  page.forEach((row, index) => known.has(identity(row)) || next.splice(index, 0, row))
  order.value = next
}

const keyOf = (item: Row) => String(item[props.itemKey] ?? '')
/** A new row often has no key until it is saved: then the object itself tells it from the others. */
const identity = (item: Row) => keyOf(item) || toRaw(item)
const labelOf = (item: Row | undefined) => {
  if (!item) return ''
  return String(typeof props.itemLabel === 'function' ? props.itemLabel(item) : (item[props.itemLabel] ?? ''))
}
const text = (key: string, fallback: string, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce((out, [name, value]) => out.replaceAll(`{${name}}`, String(value)), config.t(`ispa.sortable-list.${key}`, fallback))
const isHeld = (index: number) => state.value.held && state.value.index === index
// The click that ends a drag is not a press.
let dragged = false
const heldKey = computed(() => (state.value.held ? keyOf(order.value[state.value.index] as Row) : ''))

const FALLBACKS: Record<SortableNote, string> = {
  picked: '{label} picked up, position {position} of {total}.',
  moved: '{label}, position {position} of {total}.',
  dropped: '{label} dropped at position {position} of {total}.',
  cancelled: 'Move cancelled. {label} is back at position {position}.',
}
function announce(note: SortableNote, index: number) {
  const next = text(note, FALLBACKS[note], { label: labelOf(order.value[index]), position: index + 1, total: order.value.length })
  // The same words twice change nothing in the region and are not read again.
  live.value = next === live.value ? `${next}\u00a0` : next
}

const handleOf = (key: string) => [...(list.value?.querySelectorAll<HTMLElement>('[data-part="handle"]') ?? [])].find((el) => el.closest('li')?.dataset.key === key)
// Moving an element in the DOM drops its focus, so the handle of the moved item takes it back.
async function focusHandle(key: string) {
  await nextTick()
  handleOf(key)?.focus()
}

function commit(from: number, to: number) {
  const key = identity(order.value[to] as Row)
  takeWaiting(true)
  const at = order.value.findIndex((row) => identity(row) === key)
  // The page took the item away while it was held: there is no move to tell of.
  if (at < 0) return
  emit('update:modelValue', [...order.value])
  emit('change', { from, to: at, item: order.value[at] as Row })
}

function onKeydown(event: KeyboardEvent, index: number) {
  dragged = false
  if (props.disabled || event.altKey || event.ctrlKey || event.metaKey) return
  const before = state.value
  const step = sortableKeys(before, event.key, order.value.length, index)
  if (step.handled) event.preventDefault()
  if (!step.note) return
  const key = before.held ? heldKey.value : keyOf(order.value[index] as Row)
  if (before.held && step.state.held && step.state.index !== before.index) order.value = moveItem(order.value, before.index, step.state.index)
  if (step.note === 'cancelled') order.value = moveItem(order.value, before.index, before.from)
  state.value = step.state
  announce(step.note, step.note === 'cancelled' ? before.from : step.state.index)
  if (step.commit) commit(step.commit.from, step.commit.to)
  if (!step.state.held) takeWaiting(false)
  if (step.handled) void focusHandle(key)
}

function onClick(index: number) {
  if (props.disabled || dragged) {
    dragged = false
    return
  }
  const before = state.value
  const step = sortableKeys(before, 'Click', order.value.length, index)
  const key = before.held ? heldKey.value : keyOf(order.value[index] as Row)
  if (before.held) order.value = moveItem(order.value, before.index, index)
  state.value = step.state
  announce(step.note!, index)
  if (step.commit) commit(step.commit.from, step.commit.to)
  if (!step.state.held) takeWaiting(false)
  void focusHandle(key)
}

// Blur drops nothing: the visitor may leave the handle and come back. Only Tab or a press drops.
function onPointerdown(event: PointerEvent, index: number) {
  dragged = false
  // While an item is held a press does not drag, so the move in hand is never thrown away: the click places it.
  if (props.disabled || state.value.held || !list.value) return
  const item = (event.currentTarget as HTMLElement).closest('li')
  if (!item) return
  const handle = event.currentTarget as HTMLElement
  const key = keyOf(order.value[index] as Row)
  event.preventDefault()
  handle.focus()
  dragging.value = true
  announce('picked', index)
  const stop = startPointerSort({
    list: list.value,
    item,
    handle,
    event,
    onEnd: (result, press) => {
      dragging.value = false
      if (press) return takeWaiting(false)
      dragged = true
      if (!result) {
        announce('cancelled', index)
        takeWaiting(false)
      } else {
        order.value = moveItem(order.value, result.from, result.to)
        announce('dropped', result.to)
        commit(result.from, result.to)
      }
      void focusHandle(key)
    },
  })
  if (!stop) dragging.value = false
}
</script>

<template>
  <div ref="root" class="i-sortable-list">
    <ul ref="list" class="grid list-none gap-2 p-0" :data-disabled="disabled || undefined">
      <li
        v-for="(item, index) in order"
        :key="keyOf(item)"
        :data-key="keyOf(item)"
        :data-held="isHeld(index) || undefined"
        class="relative flex items-center gap-2 rounded-lg bg-surface p-1 pe-3 text-sm text-ink inset-ring inset-ring-border transition-[translate] duration-fast ease-smooth motion-reduce:transition-none data-[dragging=true]:z-10 data-[dragging=true]:shadow-lg data-[dragging=true]:transition-none data-[held=true]:z-10 data-[held=true]:shadow-lg data-[held=true]:inset-ring-2 data-[held=true]:inset-ring-primary-mark"
      >
        <button
          type="button"
          data-part="handle"
          class="inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-primary-soft aria-pressed:text-primary-ink"
          :disabled="disabled"
          :aria-label="text('move', 'Move {label}', { label: labelOf(item) })"
          :aria-describedby="`${uid}-help`"
          :aria-pressed="isHeld(index) ? 'true' : 'false'"
          @keydown="onKeydown($event, index)"
          @keyup.space.prevent
          @click="onClick(index)"
          @pointerdown="onPointerdown($event, index)"
        >
          <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M7 4.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 5.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm-1.5 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16 4.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM14.5 11.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16 15.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" /></svg>
        </button>
        <div class="min-w-0 flex-1" data-part="content">
          <slot name="item" :item="item" :index="index">{{ labelOf(item) }}</slot>
        </div>
      </li>
    </ul>
    <!-- Seen by those who tap: the full instructions are for screen readers. -->
    <p v-if="state.held" class="mt-2 mb-0 text-sm text-ink-muted" aria-hidden="true" data-part="hint">{{ text('hint', 'Press another handle to move the item there, or press Escape to cancel.') }}</p>
    <span :id="`${uid}-help`" class="sr-only">{{ text('instructions', 'Press Space to pick up. Use the arrow keys to move, Space to drop, Escape to cancel. Or press one handle, then another, to move the item there.') }}</span>
    <div class="sr-only" aria-live="assertive" aria-atomic="true" data-part="live">{{ live }}</div>
  </div>
</template>
