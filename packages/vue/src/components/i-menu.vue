<!--
  What it does: List of actions or choices, with the keyboard behavior of a menu. Inside a dropdown it gets the dropdown look.
  How to use it: props selectedKeys, selectable, mode; slots default; events click, select, update:selectedKeys.
  Footprint: fluid, min-width the trigger of the dropdown it is in.
  Needs: menu-item, menu-divider.
  Docs: https://element.ispa.tech/components/menu
-->
<script setup lang="ts">
import { createListbox } from '@ispa-tech/element-core'
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, provide, ref, shallowRef, useSlots, watch, type PropType } from 'vue'
import { DROPDOWN_KEY, MENU_KEY, MENU_ROOT, readMenuItems, type MenuClick, type MenuContext } from '../overlays-menu'
import IMenuDivider from './i-menu-divider.vue'
import IMenuItem from './i-menu-item.vue'

defineOptions({ name: 'IMenu' })

const props = defineProps({
  selectedKeys: { type: Array as PropType<string[]>, default: () => [] },
  /** A click chooses the item. Inside a dropdown it is off unless the page sets it. */
  selectable: { type: Boolean, default: true },
  mode: { type: String as PropType<'vertical' | 'inline'>, default: 'vertical' },
})

const emit = defineEmits<{ click: [payload: MenuClick]; select: [payload: MenuClick & { selectedKeys: string[] }]; 'update:selectedKeys': [keys: string[]] }>()

const slots = useSlots()
const instance = getCurrentInstance()
const dropdown = inject(DROPDOWN_KEY, null)
// `selectable` has a default of true, so "left out" is read from what the page wrote.
const written = () => {
  const given = instance?.vnode.props ?? {}
  return 'selectable' in given
}
const canSelect = computed(() => (dropdown && !written() ? false : props.selectable))
const look = computed<MenuContext['look']>(() => (dropdown ? 'dropdown' : props.mode === 'inline' ? 'inline' : 'standalone'))

const entries = computed(() => readMenuItems(slots.default?.() ?? [], (type) => type === IMenuItem, (type) => type === IMenuDivider))
const activeKey = ref<string | null>(null)
const root = ref<HTMLElement | null>(null)
const itemEl = (key: string) => [...(root.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])].find((el) => el.dataset.key === key) ?? null

// The items on the page, in order: an item without a Vue `key` finds the key of its place through them.
const rendered = shallowRef<HTMLElement[]>([])
const measure = () => (rendered.value = [...(root.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])])
onMounted(measure)
watch(entries, measure, { flush: 'post' })
const keyOf = (el: HTMLElement) => (rendered.value.length === entries.value.length ? (entries.value[rendered.value.indexOf(el)]?.key ?? '') : '')

const listbox = createListbox({
  count: () => entries.value.length,
  isDisabled: (index) => entries.value[index]?.disabled === true,
  label: (index) => entries.value[index]?.label ?? '',
  // Enter clicks the focused item, so the item's own listener and the menu's both run.
  onSelect: (index) => {
    const entry = entries.value[index]
    if (entry) itemEl(entry.key)?.click()
  },
})
const stop = listbox.subscribe((index) => {
  const entry = entries.value[index]
  activeKey.value = entry?.key ?? null
  if (entry) itemEl(entry.key)?.focus()
})
onBeforeUnmount(stop)

function onFocusin(event: FocusEvent) {
  const el = (event.target as HTMLElement).closest<HTMLElement>('[role="menuitem"]')
  if (!el) return
  const index = entries.value.findIndex((entry) => entry.key === el.dataset.key)
  if (index >= 0 && index !== listbox.active) listbox.setActive(index)
}
function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === ' ') {
    if (listbox.active >= 0) {
      event.preventDefault()
      listbox.onKeydown(new KeyboardEvent('keydown', { key: 'Enter' }))
    }
    return
  }
  // Enter is used up here. Left alone, its key press would reach the trigger the focus returns to (a dropdown
  // closes on the choice) and click it open again.
  if (event.key === 'Enter') event.preventDefault()
  if (listbox.onKeydown(event)) return
  if (event.key.length === 1) listbox.typeahead(event.key)
}

function press(key: string, event: Event, itemClick: (payload: MenuClick) => void) {
  const payload: MenuClick = { key, keyPath: [key], domEvent: event }
  // The page's handlers may throw: the dropdown still closes.
  try {
    itemClick(payload)
  } finally {
    try {
      emit('click', payload)
      if (canSelect.value) {
        const selectedKeys = [key]
        emit('update:selectedKeys', selectedKeys)
        emit('select', { ...payload, selectedKeys })
      }
    } finally {
      dropdown?.close()
    }
  }
}

provide(MENU_KEY, {
  get look() {
    return look.value
  },
  activeKey,
  keyOf,
  isSelected: (key) => canSelect.value && props.selectedKeys.includes(key),
  press,
})
</script>

<template>
  <ul
    ref="root"
    role="menu"
    aria-orientation="vertical"
    :tabindex="dropdown || activeKey !== null ? -1 : 0"
    :class="MENU_ROOT[look]"
    @keydown="onKeydown"
    @focusin="onFocusin"
  >
    <slot />
  </ul>
</template>
