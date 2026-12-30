<!--
  What it does: Field that chooses a path through a tree of options, one column per level, with search and several paths at once.
  How to use it: props modelValue, options, fieldNames, changeOnSelect, multiple, showSearch, allowClear, placeholder, disabled, notFoundContent, size, status; slots none; events update:modelValue, change, search, dropdownVisibleChange, focus, blur.
  Footprint: fluid, min-width 160px; full width inside a form item, height 24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags.
  Needs: none.
  Docs: https://element.ispa.tech/components/cascader
-->
<script setup lang="ts">
import { buildNodes, checkState, findNode, pathOf, searchNodes, toggleChecked, type CascaderFieldNames, type CascaderNode, isImeKey, createComposition } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'
import { CLOSE_ICON } from '../icons'
import PickerShell from '../pickers/picker-shell.vue'

// class and style go to the root; every other attribute goes to the input.
defineOptions({ name: 'ICascader', inheritAttrs: false })

type SearchOption = { filter?: (inputValue: string, path: unknown[]) => boolean }

const props = defineProps({
  /** A path of values, or with `multiple` an array of paths. */
  modelValue: { type: Array as PropType<unknown[] | null>, default: null },
  options: { type: Array as PropType<unknown[]>, default: () => [] },
  fieldNames: { type: Object as PropType<CascaderFieldNames>, default: () => ({}) },
  changeOnSelect: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  showSearch: { type: [Boolean, Object] as PropType<boolean | SearchOption>, default: false },
  allowClear: { type: Boolean, default: true },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  notFoundContent: { type: String, default: '' },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change', 'search', 'dropdownVisibleChange', 'focus', 'blur'])

const attrs = useAttrs()
const config = useIspaConfig()
const field = useFormField()
const off = computed(() => props.disabled || field.disabled())
const valueId = useId()

const tree = computed(() => buildNodes(props.options, props.fieldNames))
const input = ref<HTMLInputElement | null>(null)
const shell = ref<InstanceType<typeof PickerShell> | null>(null)
const isOpen = ref(false)
const query = ref('')
const searchable = computed(() => props.showSearch !== false)
const searching = computed(() => searchable.value && query.value.trim() !== '')
const labelOf = (node: CascaderNode) => pathOf(node).map((n) => n.label).join(' / ')

// What is chosen.
const paths = computed<unknown[][]>(() => (props.multiple ? ((props.modelValue ?? []) as unknown[][]) : props.modelValue?.length ? [props.modelValue as unknown[]] : []))
const chosen = computed(() => paths.value.map((p) => findNode(tree.value, p)).filter((n): n is CascaderNode => n !== null))
const display = computed(() => (props.multiple || !chosen.value[0] ? '' : labelOf(chosen.value[0])))
const hasValue = computed(() => chosen.value.length > 0)

// Where the highlight is: a path of values, one per column. In a search it is an index in the list.
const focusPath = ref<unknown[]>([])
const searchIndex = ref(0)
const results = computed(() => {
  if (!searching.value) return []
  const filter = typeof props.showSearch === 'object' ? props.showSearch.filter : undefined
  return searchNodes(tree.value, query.value, filter ? (q, path) => filter(q, path.map((n) => n.raw)) : undefined, props.changeOnSelect)
})
const columns = computed(() => {
  const cols: CascaderNode[][] = [tree.value]
  let level = tree.value
  for (const value of focusPath.value) {
    const node = level.find((n) => n.value === value)
    if (!node?.children.length) break
    cols.push(node.children)
    level = node.children
  }
  return cols
})
const highlight = computed(() => (searching.value ? (results.value[searchIndex.value] ?? null) : findNode(tree.value, focusPath.value)))
const enabled = (list: CascaderNode[]) => list.filter((n) => !n.disabled)

function setOpen(next: boolean) {
  if (next === isOpen.value || (next && off.value)) return
  isOpen.value = next
  emit('dropdownVisibleChange', next)
  if (next) {
    const first = enabled(tree.value)[0]
    const start = !props.multiple && chosen.value[0] ? pathOf(chosen.value[0]).map((n) => n.value) : first ? [first.value] : []
    focusPath.value = start
    searchIndex.value = 0
  } else setQuery('')
}
// While an input method composes, the text filters the list, but the page is asked only at a pause: it is not finished. This is the text before.
const composition = createComposition()
let untold: string | null = null
function setQuery(text: string, holds = false) {
  const before = untold
  if (text === query.value && (before === null || holds)) return
  if (text !== query.value) searchIndex.value = 0
  untold = holds ? (before ?? query.value) : null
  query.value = text
  if (holds && text !== untold) composition.paused(() => setQuery(text))
  else composition.forget()
  if (!holds && text !== '' && text !== before) emit('search', text)
}
onBeforeUnmount(composition.forget)
const close = () => {
  setOpen(false)
  void nextTick(() => input.value?.focus())
}

// --- choosing
const selectedOptions = (list: CascaderNode[][]) => list.map((p) => p.map((n) => n.raw))
function commit(value: unknown[] | undefined, nodes: CascaderNode[]) {
  emit('update:modelValue', value)
  emit('change', value, props.multiple ? selectedOptions((value as unknown[][] | undefined ?? []).map((p) => pathOf(findNode(tree.value, p)!))) : nodes.map((n) => n.raw))
  field.onFieldChange()
}
function choose(node: CascaderNode) {
  if (node.disabled) return
  const chain = pathOf(node)
  if (props.multiple) {
    const next = toggleChecked(tree.value, paths.value, node)
    commit(next, [])
    return
  }
  focusPath.value = chain.map((n) => n.value)
  if (node.children.length && !props.changeOnSelect) return
  commit(chain.map((n) => n.value), chain)
  if (!node.children.length) {
    setOpen(false)
    void nextTick(() => input.value?.focus())
  }
}
/** A click or Enter on a row: a branch opens, a leaf chooses (a branch too with changeOnSelect). */
function activate(node: CascaderNode) {
  if (node.disabled) return
  if (searching.value) {
    choose(node)
    if (!props.multiple) setQuery('')
    return
  }
  if (props.multiple) {
    if (node.children.length) focusPath.value = pathOf(node).map((n) => n.value)
    else choose(node)
  } else choose(node)
}
const remove = (node: CascaderNode) => {
  const next = (props.modelValue as unknown[][]).filter((p) => findNode(tree.value, p) !== node)
  commit(next, [])
}
function clear() {
  commit(props.multiple ? [] : undefined, [])
  setQuery('')
  setOpen(false)
}

// --- keyboard
function sibling(step: number | 'first' | 'last') {
  const depth = focusPath.value.length - 1
  const list = columns.value[Math.max(0, depth)] ?? tree.value
  const live = enabled(list)
  if (!live.length) return
  const at = live.findIndex((n) => n.value === focusPath.value[depth])
  const target = step === 'first' ? live[0] : step === 'last' ? live[live.length - 1] : live[Math.min(live.length - 1, Math.max(0, at + step))]
  if (target) focusPath.value = [...focusPath.value.slice(0, Math.max(0, depth)), target.value]
}
function onKeydown(event: KeyboardEvent) {
  if (off.value || isImeKey(event)) return
  const key = event.key
  if (key === 'Backspace' && props.multiple && query.value === '' && chosen.value.length) {
    remove(chosen.value[chosen.value.length - 1]!)
    return
  }
  if ((key === 'Backspace' || key === 'Delete') && !props.multiple && props.allowClear && query.value === '' && hasValue.value) {
    clear()
    return
  }
  if (!isOpen.value) {
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || (key === ' ' && !searchable.value)) {
      event.preventDefault()
      setOpen(true)
    }
    return
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault()
    const step = key === 'ArrowDown' ? 1 : -1
    if (searching.value) searchIndex.value = Math.min(results.value.length - 1, Math.max(0, searchIndex.value + step))
    else sibling(step)
  } else if (key === 'Home' || key === 'End') {
    if (searching.value || searchable.value) return // the text field keeps them
    event.preventDefault()
    sibling(key === 'Home' ? 'first' : 'last')
  } else if (key === 'ArrowRight' && !searching.value && (!searchable.value || query.value === '')) {
    const node = highlight.value
    const child = node ? enabled(node.children)[0] : undefined
    if (node && child) {
      event.preventDefault()
      focusPath.value = [...pathOf(node).map((n) => n.value), child.value]
    }
  } else if (key === 'ArrowLeft' && !searching.value && (!searchable.value || query.value === '')) {
    if (focusPath.value.length > 1) {
      event.preventDefault()
      focusPath.value = focusPath.value.slice(0, -1)
    }
  } else if (key === 'Enter' || (key === ' ' && !searchable.value)) {
    event.preventDefault()
    // With `multiple` Enter checks a branch too; ArrowRight opens it.
    if (highlight.value) (props.multiple ? choose : activate)(highlight.value)
  }
}
// Typing opens the menu.
function onInput(event: Event) {
  setOpen(true)
  setQuery((event.target as HTMLInputElement).value, composition.holds(event))
}
function onCompositionEnd(event: Event) {
  composition.end()
  setQuery((event.target as HTMLInputElement).value)
}
function onFieldClick() {
  if (off.value) return
  input.value?.focus()
  setOpen(!isOpen.value || searchable.value ? true : false)
}
function onBlur(event: FocusEvent) {
  composition.forget()
  if ((event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')) return
  emit('blur', event)
  field.onFieldBlur()
}

// --- rendering helpers
const panelId = computed(() => shell.value?.panelId ?? '')
const idOf = (depth: number, index: number) => `${panelId.value}-${depth}-${index}`
const activeId = computed(() => {
  if (!isOpen.value) return undefined
  if (searching.value) return results.value.length ? `${panelId.value}-s-${searchIndex.value}` : undefined
  const depth = focusPath.value.length - 1
  const at = (columns.value[depth] ?? []).findIndex((n) => n.value === focusPath.value[depth])
  return at >= 0 ? idOf(depth, at) : undefined
})
// The highlight moves without the focus, so its row and column are scrolled into view here.
watch(
  [activeId, () => columns.value.length],
  async ([id]) => {
    await nextTick()
    const row = id ? document.getElementById(id) : null
    if (!row) return
    // A column that just opened beside it first, then the row itself, which wins on a narrow screen.
    row.parentElement?.parentElement?.lastElementChild?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    row.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  },
  { flush: 'post' },
)
const isOnPath = (depth: number, node: CascaderNode) => focusPath.value[depth] === node.value
const isChosenLeaf = (node: CascaderNode) => !props.multiple && chosen.value[0] === node
const emptyText = computed(() => props.notFoundContent || config.t('ispa.cascader.empty', 'No data'))
const state = computed(() => props.status || field.status())
const rootAttrs = computed(() => ({ class: attrs.class as never, style: attrs.style as never }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
const ITEM = 'flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-3 text-ink'

defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), open: () => setOpen(true), close: () => setOpen(false), input })
</script>

<template>
  <PickerShell
    ref="shell"
    :open="isOpen"
    :size="size"
    :status="state"
    :disabled="off"
    :page-class="rootAttrs.class"
    :class="rootAttrs.class"
    :style="rootAttrs.style"
    width="w-48"
    icon="arrow"
    :multiline="multiple"
    :multiselectable="multiple"
    :panel-role="searching ? 'listbox' : 'tree'"
    panel-class="p-0"
    :panel-label="inputAttrs['aria-label'] as string | undefined ?? placeholder"
    :can-clear="allowClear && hasValue && !off"
    :clear-label="config.t('ispa.cascader.clear', 'Clear')"
    @update:open="setOpen"
    @clear="clear"
    @escape="close"
  >
    <template #default="{ panelId: id }">
      <div class="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-1" :class="multiple ? 'h-auto' : 'h-full flex-nowrap'" @click="onFieldClick">
        <span
          v-for="node in multiple ? chosen : []"
          :key="labelOf(node)"
          class="inline-flex max-w-full items-center gap-1 rounded-md bg-surface-sunken px-2"
          :class="off ? null : 'text-ink'"
          data-part="tag"
        >
          <span class="truncate">{{ labelOf(node) }}</span>
          <button type="button" tabindex="-1" class="relative before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:text-ink" :aria-label="config.t('ispa.cascader.remove', 'Remove')" data-part="tag-remove" @mousedown.prevent @click.stop="remove(node)">
            <svg class="size-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
          </button>
        </span>
        <span class="relative flex min-w-10 flex-1 items-center self-stretch" :class="multiple ? 'min-h-6' : 'h-full'">
          <span v-if="query === '' && !(multiple && hasValue)" class="pointer-events-none absolute inset-0 flex items-center truncate" :class="off ? null : hasValue ? 'text-ink' : 'text-ink-faint'" data-part="value">{{ hasValue ? display : placeholder }}</span>
          <input
            :id="field.id()"
            ref="input"
            class="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none disabled:cursor-not-allowed"
            :class="[NATIVE_CONTROL_RESET, searchable ? null : 'cursor-pointer caret-transparent']"
            v-bind="inputAttrs"
            :value="query"
            type="text"
            role="combobox"
            autocomplete="off"
            aria-haspopup="tree"
            :aria-expanded="isOpen ? 'true' : 'false'"
            :aria-controls="id"
            :aria-activedescendant="activeId"
            :aria-autocomplete="searchable ? 'list' : undefined"
            :aria-invalid="state === 'error' ? 'true' : undefined"
            :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
            :aria-describedby="field.describedBy(attrs['aria-describedby'], valueId)"
            :readonly="!searchable"
            :disabled="off"
            @input="onInput"
            @compositionstart="composition.start"
            @compositionend="onCompositionEnd"
            @keydown="onKeydown"
            @focus="emit('focus', $event)"
            @blur="onBlur"
          />
          <!-- The input holds the search text, so its description carries the chosen path to assistive technology. -->
          <span :id="valueId" hidden data-part="value-text">{{ chosen.map(labelOf).join(', ') }}</span>
        </span>
      </div>
    </template>
    <template #suffix>
      <svg class="size-3.5 transition-transform duration-fast motion-reduce:transition-none" :class="[isOpen ? 'rotate-180' : null, hasValue && allowClear && !off ? 'group-hover/picker:hidden [@media(hover:none)]:hidden' : null]" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="arrow">
        <path d="M5 8l5 5 5-5" />
      </svg>
    </template>
    <template #panel>
      <div v-if="searching" class="max-h-64 min-w-40 overflow-y-auto p-1">
        <div v-if="!results.length" class="px-3 py-4 text-center text-ink-faint" data-part="empty">{{ emptyText }}</div>
        <div
          v-for="(node, i) in results"
          :key="labelOf(node)"
          :id="`${panelId}-s-${i}`"
          role="option"
          :class="[ITEM, i === searchIndex ? 'bg-surface-hover inset-ring-2 inset-ring-focus' : null, node.disabled ? 'cursor-not-allowed text-ink-faint' : null]"
          :aria-selected="multiple ? (checkState(tree, paths, node) === 'checked' ? 'true' : 'false') : (isChosenLeaf(node) ? 'true' : 'false')"
          :aria-disabled="node.disabled ? 'true' : undefined"
          @click="activate(node)"
        >{{ labelOf(node) }}</div>
      </div>
      <div v-else-if="!tree.length" class="min-w-40 px-3 py-4 text-center text-sm text-ink-faint" data-part="empty">{{ emptyText }}</div>
      <div v-else class="flex max-w-full overflow-x-auto" data-part="columns">
        <div
          v-for="(list, depth) in columns"
          :key="depth"
          role="group"
          :data-column="depth"
          class="max-h-64 min-w-32 shrink-0 overflow-y-auto border-border p-1 not-last:border-r"
        >
          <div
            v-for="(node, i) in list"
            :id="idOf(depth, i)"
            :key="`${String(node.value)}`"
            role="treeitem"
            :aria-level="depth + 1"
            :aria-expanded="node.children.length ? (isOnPath(depth, node) && columns[depth + 1] ? 'true' : 'false') : undefined"
            :aria-selected="multiple ? undefined : (chosen[0] && pathOf(chosen[0])[depth] === node ? 'true' : 'false')"
            :aria-checked="multiple ? (checkState(tree, paths, node) === 'checked' ? 'true' : checkState(tree, paths, node) === 'some' ? 'mixed' : 'false') : undefined"
            :aria-disabled="node.disabled ? 'true' : undefined"
            :class="[
              ITEM,
              isOnPath(depth, node) ? 'bg-surface-hover' : null,
              highlight === node ? 'inset-ring-2 inset-ring-focus' : null,
              !multiple && chosen[0] && pathOf(chosen[0])[depth] === node ? 'font-semibold text-primary-ink' : null,
              node.disabled ? 'cursor-not-allowed text-ink-faint' : 'hover:bg-surface-hover',
            ]"
            @click="activate(node)"
          >
            <span
              v-if="multiple"
              class="flex size-4 shrink-0 items-center justify-center rounded-sm inset-ring"
              :class="checkState(tree, paths, node) === 'none' ? 'inset-ring-border-strong' : 'bg-primary-mark text-on-primary inset-ring-primary-mark'"
              data-part="checkbox"
              @click.stop="choose(node)"
            >
              <svg v-if="checkState(tree, paths, node) === 'checked'" class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
              <svg v-else-if="checkState(tree, paths, node) === 'some'" class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 10h10" /></svg>
            </span>
            <span class="min-w-0 flex-1 truncate">{{ node.label }}</span>
            <svg v-if="node.children.length" class="size-3.5 shrink-0 text-ink-faint" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="chevron"><path d="M8 5l5 5-5 5" /></svg>
          </div>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
