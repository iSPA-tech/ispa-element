<!--
  What it does: A search box in a dialog that finds a page or an action as you type and runs it with the keyboard.
  How to use it: props modelValue, items, placeholder, hotkey, label; slots none; events update:modelValue, select.
  Footprint: fixed, min-width the window width minus 2rem, up to 36rem, height up to 60% of the window; the list scrolls.
  Needs: none.
  Docs: https://element.ispa.tech/components/command-palette
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { createListbox, filterCommands, matchesHotkey, safeHref } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useModalDialog } from '../composables/modal-dialog'
import { useRouterLink } from '../composables/router-link'
import IIcon from './i-icon.vue'

defineOptions({ name: 'ICommandPalette' })

type Item = { id: string; label: string; group?: string; hint?: string; icon?: string; href?: string; keywords?: string[] }

const props = defineProps({
  /** Whether it is open. Works with `v-model`. */
  modelValue: { type: Boolean, default: false },
  /** The commands: `{ id, label, group?, hint?, icon?, href?, keywords? }`. */
  items: { type: Array as () => Item[], default: () => [] },
  /** Placeholder of the search box. */
  placeholder: { type: String, default: '' },
  /** Key that opens and closes it, such as `mod+k`; empty turns it off. */
  hotkey: { type: String, default: 'mod+k' },
  /** Accessible name of the dialog. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', open: boolean): void; (e: 'select', item: Item): void }>()

const config = useIspaConfig()
const id = useId()
const listId = `${id}-list`

const open = ref(props.modelValue)
watch(() => props.modelValue, (value) => (open.value = value))
function setOpen(value: boolean) {
  if (open.value === value) return
  open.value = value
  emit('update:modelValue', value)
}

const query = ref('')
const input = ref<HTMLInputElement | null>(null)
const list = computed(() => (Array.isArray(props.items) ? props.items.filter((item) => item && typeof item.label === 'string') : []))
// Results in the order they appear: the groups in the order they are first seen, each with its own results.
const sections = computed(() => {
  const found = filterCommands(list.value, query.value)
  const order: string[] = []
  const by = new Map<string, Item[]>()
  for (const item of found) {
    const group = item.group ?? ''
    if (!by.has(group)) {
      by.set(group, [])
      order.push(group)
    }
    by.get(group)!.push(item)
  }
  let next = 0
  return order.map((group) => ({ group, rows: by.get(group)!.map((item) => ({ item, index: next++ })) }))
})
const flat = computed(() => sections.value.flatMap((section) => section.rows.map((row) => row.item)))

const optionId = (index: number) => `${id}-opt-${index}`
const active = ref(-1)
const box = createListbox({ count: () => flat.value.length, onSelect: (index) => activate(index) })
box.subscribe((index) => {
  active.value = index
  // The focus stays in the search box, so the browser does not scroll the list: keep the active result in view.
  if (index >= 0) void nextTick(() => document.getElementById(optionId(index))?.scrollIntoView?.({ block: 'nearest' }))
})
watch(flat, (rows) => {
  box.reset()
  if (rows.length > 0) box.setActive(0)
})

// A path of this application goes through its router, so the page is not loaded again.
const routerLink = useRouterLink()
const routed = (item: Item) => !!routerLink && /^\/(?!\/)/.test(safeHref(item.href) ?? '')
function choose(item: Item) {
  emit('select', item)
  setOpen(false)
  const href = safeHref(item.href)
  // A routed row is a RouterLink, which navigates on the same click.
  if (href && !routed(item)) window.location.assign(href)
}
/** Enter runs the row as a click does. */
function activate(index: number) {
  const row = document.getElementById(optionId(index))
  if (row) row.click()
  else choose(flat.value[index]!)
}
function onInputKey(event: KeyboardEvent) {
  // While an input method composes, Enter and the arrows belong to it (229 is Safari's key code for that).
  if (event.isComposing || event.keyCode === 229) return
  box.onKeydown(event)
}
// `v-model` would wait for the composition to end, and the list would lag behind the text.
const onType = (event: Event) => (query.value = (event.target as HTMLInputElement).value)

const { setDialog, onCancel, onMousedown, onClick } = useModalDialog({
  open: () => open.value,
  keyboard: () => true,
  maskClosable: () => true,
  requestClose: () => setOpen(false),
  changed: (isOpen) => {
    if (!isOpen) return
    query.value = ''
    box.reset()
    if (flat.value.length > 0) box.setActive(0)
    nextTick(() => input.value?.focus())
  },
})

const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
function onHotkey(event: KeyboardEvent) {
  if (!matchesHotkey(event, props.hotkey)) return
  // A hotkey with no Ctrl or Cmd must not steal the key from a field.
  if (!event.ctrlKey && !event.metaKey && editable(event.target)) return
  event.preventDefault()
  setOpen(!open.value)
}
onMounted(() => {
  if (props.hotkey) document.addEventListener('keydown', onHotkey)
})
onBeforeUnmount(() => {
  if (props.hotkey) document.removeEventListener('keydown', onHotkey)
})

const name = computed(() => props.label || config.t('ispa.command-palette.label', 'Command palette'))
const hint = computed(() => props.placeholder || config.t('ispa.command-palette.placeholder', 'Type a command or search'))
</script>

<template>
  <dialog
    :ref="setDialog"
    class="i-command-palette fixed inset-x-4 top-[12vh] m-0 mx-auto w-auto max-w-xl overflow-hidden rounded-xl bg-surface p-0 text-ink shadow-lg inset-ring inset-ring-border-strong backdrop:bg-shade-strong transition-[opacity,overlay,display] duration-fast transition-discrete not-open:pointer-events-none not-open:opacity-0 motion-reduce:transition-none expressive:animate-pop-in"
    :aria-label="name"
    @cancel="onCancel"
    @mousedown="onMousedown"
    @click="onClick"
  >
    <div class="flex items-center gap-3 border-b border-border px-4">
      <svg class="size-5 shrink-0 text-ink-faint" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clip-rule="evenodd" /></svg>
      <input
        ref="input"
        :value="query"
        @input="onType"
        type="text"
        role="combobox"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        class="h-12 w-full bg-transparent text-sm text-ink outline-0 placeholder:text-ink-faint"
        :placeholder="hint"
        :aria-label="name"
        aria-autocomplete="list"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="listId"
        :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
        @keydown="onInputKey"
      />
    </div>
    <div class="max-h-[60vh] overflow-y-auto p-2">
      <p v-if="flat.length === 0" class="m-0 px-3 py-8 text-center text-sm text-ink-muted" data-part="empty" role="status">{{ config.t('ispa.command-palette.empty', 'No results') }}</p>
      <div v-show="flat.length > 0" :id="listId" role="listbox" :aria-label="name">
        <div v-for="section in sections" :key="section.group" :role="section.group ? 'group' : 'presentation'" :aria-label="section.group || undefined">
          <p v-if="section.group" class="m-0 px-3 pt-2 pb-1 text-xs font-semibold text-ink-muted" data-part="group-label" aria-hidden="true">{{ section.group }}</p>
          <component
            :is="routed(row.item) ? routerLink : 'div'"
            v-for="row in section.rows"
            :id="optionId(row.index)"
            :key="row.item.id"
            v-bind="routed(row.item) ? { to: row.item.href, tabindex: -1 } : {}"
            role="option"
            :aria-selected="active === row.index ? 'true' : 'false'"
            class="group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink no-underline aria-selected:bg-primary-soft aria-selected:text-primary-ink"
            data-part="option"
            @mousemove="box.setActive(row.index)"
            @click="choose(row.item)"
          >
            <IIcon v-if="row.item.icon" :icon="row.item.icon" :size="16" class="shrink-0" data-part="icon" />
            <span class="min-w-0 flex-1 truncate">{{ row.item.label }}</span>
            <span v-if="row.item.hint" class="shrink-0 text-xs text-ink-muted group-aria-selected:text-primary-ink" data-part="hint">{{ row.item.hint }}</span>
            <kbd class="invisible shrink-0 font-sans text-xs group-aria-selected:visible" aria-hidden="true" data-part="enter">&crarr;</kbd>
          </component>
        </div>
      </div>
    </div>
  </dialog>
</template>
