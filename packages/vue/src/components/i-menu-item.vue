<!--
  What it does: One entry of a menu.
  How to use it: props danger, disabled; slots default, icon; events click.
  Footprint: fluid, height 32px: 5px 12px padding and a line height of 22px.
  Needs: none.
  Docs: https://element.ispa.tech/components/menu-item
-->
<script setup lang="ts">
import { computed, getCurrentInstance, inject, ref, useSlots } from 'vue'
import { MENU_KEY, menuItemClass, type MenuClick } from '../overlays-menu'

defineOptions({ name: 'IMenuItem' })

const props = defineProps({
  /** The text and the icon take the danger color. */
  danger: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits<{ click: [payload: MenuClick] }>()
const slots = useSlots()
const menu = inject(MENU_KEY, null)
const instance = getCurrentInstance()
const root = ref<HTMLElement | null>(null)
// The key is the Vue `key` of the element, as on a-menu-item; without one, `item_<position>` from the menu.
const key = computed(() => {
  const own = instance?.vnode.key
  return own !== null && own !== undefined ? String(own) : root.value ? (menu?.keyOf(root.value) ?? '') : ''
})
const selected = computed(() => menu?.isSelected(key.value) ?? false)
const active = computed(() => menu?.activeKey.value === key.value)
const look = computed(() => menu?.look ?? 'standalone')

function onClick(event: MouseEvent) {
  if (props.disabled) return
  const run = (payload: MenuClick) => emit('click', payload)
  if (menu) menu.press(key.value, event, run)
  else run({ key: key.value, keyPath: [key.value], domEvent: event })
}
</script>

<template>
  <li
    ref="root"
    role="menuitem"
    :data-key="key"
    :data-active="active || undefined"
    :tabindex="active ? 0 : -1"
    :aria-disabled="disabled ? 'true' : undefined"
    :aria-current="selected ? 'true' : undefined"
    :class="menuItemClass(look, { disabled, danger, selected })"
    @click="onClick"
  >
    <span v-if="slots.icon" class="inline-flex size-4 shrink-0 items-center justify-center text-sm" data-part="icon"><slot name="icon" /></span>
    <span class="min-w-0 flex-1"><slot /></span>
  </li>
</template>
