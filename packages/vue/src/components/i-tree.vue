<!--
  What it does: Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
  How to use it: props treeData, fieldNames, blockNode, showLine, defaultExpandAll, expandedKeys, selectedKeys, checkedKeys, checkable, loadData; slots title; events update:expandedKeys, update:selectedKeys, update:checkedKeys, expand, select, check.
  Footprint: fluid, height rows of 24px, 32px with block nodes.
  Needs: none.
  Docs: https://element.ispa.io/components/tree
-->
<script setup lang="ts">
import { allExpandableKeys, buildTree, checkInfo, flattenTree, toggleCheck, treeNavigate, type TreeFieldNames, type TreeKey, type TreeNode } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'

// class and style go to the root; every other attribute (aria-label, data-testid) too.
defineOptions({ name: 'ITree' })

type DataNode = Record<string, unknown>

const props = defineProps({
  treeData: { type: Array as PropType<unknown[]>, default: () => [] },
  fieldNames: { type: Object as PropType<TreeFieldNames>, default: () => ({}) },
  blockNode: { type: Boolean, default: false },
  showLine: { type: [Boolean, Object] as PropType<boolean | { showLeafIcon?: boolean }>, default: false },
  defaultExpandAll: { type: Boolean, default: false },
  expandedKeys: { type: Array as PropType<TreeKey[] | null>, default: null },
  selectedKeys: { type: Array as PropType<TreeKey[] | null>, default: null },
  checkedKeys: { type: Array as PropType<TreeKey[] | null>, default: null },
  checkable: { type: Boolean, default: false },
  loadData: { type: Function as PropType<((node: DataNode) => Promise<unknown> | void) | null>, default: null },
})
const emit = defineEmits(['update:expandedKeys', 'update:selectedKeys', 'update:checkedKeys', 'expand', 'select', 'check'])

const config = useIspaConfig()
const root = ref<HTMLElement | null>(null)
const tree = computed(() => buildTree(props.treeData, props.fieldNames))
const byKey = computed(() => {
  const map = new Map<string, TreeNode>()
  const walk = (list: TreeNode[]) => list.forEach((n) => (map.set(String(n.key), n), walk(n.children)))
  walk(tree.value)
  return map
})

// Each of the three key lists is the page's (`v-model:expandedKeys` and so on) or, when it is left alone, kept here.
const expandedInner = ref<TreeKey[]>([])
const selectedInner = ref<TreeKey[]>([])
const checkedInner = ref<TreeKey[]>([])
const expandedList = computed(() => props.expandedKeys ?? expandedInner.value)
const selectedList = computed(() => props.selectedKeys ?? selectedInner.value)
const checkedList = computed(() => props.checkedKeys ?? checkedInner.value)
const expandedSet = computed(() => new Set(expandedList.value))
const selectedSet = computed(() => new Set(selectedList.value))
const checks = computed(() => checkInfo(tree.value, checkedList.value))

// `defaultExpandAll` applies once, to the first data the tree gets.
let appliedDefault = false
watch(tree, (roots) => {
  if (appliedDefault || !roots.length) return
  appliedDefault = true
  if (props.defaultExpandAll && props.expandedKeys === null) expandedInner.value = allExpandableKeys(roots)
}, { immediate: true })

// A node is a parent when it has children, or when it can load them (`loadData`, or `isLeaf: false`).
const canExpand = (node: TreeNode) => node.children.length > 0 || (!node.isLeaf && (props.loadData !== null || (node.raw as DataNode).isLeaf === false))
const rows = computed(() => flattenTree(tree.value, expandedSet.value))

/** The node as it is wrapped for events and slots: the data fields, `key`, `title` and `dataRef`. */
const nodeInfo = (node: TreeNode): DataNode => ({
  ...(node.raw as DataNode),
  key: node.key,
  title: node.title,
  dataRef: node.raw,
  expanded: expandedSet.value.has(node.key),
  selected: selectedSet.value.has(node.key),
  checked: checks.value.checked.has(node.key),
  loading: loadingKeys.value.includes(node.key),
})
const nodesOf = (list: readonly TreeKey[]) => list.map((k) => byKey.value.get(String(k))).filter((n): n is TreeNode => !!n).map(nodeInfo)

// --- expanding and loading
const loadingKeys = ref<TreeKey[]>([])
const loadedKeys = new Set<TreeKey>()
watch(byKey, (map) => loadedKeys.forEach((key) => map.get(String(key))?.children.length && loadedKeys.delete(key)))
function setExpanded(next: TreeKey[], node: TreeNode, expanded: boolean) {
  expandedInner.value = next
  emit('update:expandedKeys', next)
  emit('expand', next, { expanded, node: nodeInfo(node) })
}
async function open(node: TreeNode) {
  setExpanded([...expandedList.value, node.key], node, true)
  if (!props.loadData || node.isLeaf || node.children.length || loadedKeys.has(node.key)) return
  loadingKeys.value = [...loadingKeys.value, node.key]
  try {
    await props.loadData(nodeInfo(node))
    // Only a node that came back empty is remembered: one that loses its children in a later refresh loads again.
    if (!byKey.value.get(String(node.key))?.children.length) loadedKeys.add(node.key)
  } catch {
    // A node that could not load closes again, so a second click tries again.
    setExpanded(expandedList.value.filter((k) => k !== node.key), node, false)
  } finally {
    loadingKeys.value = loadingKeys.value.filter((k) => k !== node.key)
  }
}
const close = (node: TreeNode) => setExpanded(expandedList.value.filter((k) => k !== node.key), node, false)
function toggle(node: TreeNode) {
  if (!canExpand(node) || loadingKeys.value.includes(node.key)) return
  if (expandedSet.value.has(node.key)) close(node)
  else void open(node)
}

// --- selecting and checking
function select(node: TreeNode, event: Event) {
  if (node.disabled) return
  const selected = !selectedSet.value.has(node.key)
  const next = selected ? [node.key] : []
  selectedInner.value = next
  emit('update:selectedKeys', next)
  emit('select', next, { selected, node: nodeInfo(node), selectedNodes: nodesOf(next), event })
}
function check(node: TreeNode, event: Event) {
  if (node.disabled) return
  const next = toggleCheck(tree.value, checkedList.value, node)
  checkedInner.value = next
  emit('update:checkedKeys', next)
  emit('check', next, { checked: next.includes(node.key), node: nodeInfo(node), checkedNodes: nodesOf(next), event })
}

// --- the keyboard: one tab stop that follows the focus
const focusKey = ref<TreeKey | null>(null)
const tabKey = computed(() => {
  const visible = rows.value.map((r) => r.node.key)
  if (focusKey.value !== null && visible.includes(focusKey.value)) return focusKey.value
  return selectedList.value.find((k) => visible.includes(k)) ?? visible[0]
})
async function moveFocus(key: TreeKey) {
  focusKey.value = key
  await nextTick()
  ;[...(root.value?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])].find((el) => el.dataset.key === String(key))?.focus()
}
function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  // Keys typed in a control inside a node (a field or a button in the `title` slot) are that control's.
  const el = event.target as HTMLElement
  const node = el.getAttribute('role') === 'treeitem' ? byKey.value.get(el.dataset.key ?? '') : undefined
  if (!node) return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (event.key === ' ' && props.checkable) check(node, event)
    else select(node, event)
    return
  }
  const move = treeNavigate(rows.value, node.key, event.key, expandedSet.value, canExpand)
  if (!move) return
  event.preventDefault()
  if (move.focus !== undefined) void moveFocus(move.focus)
  else if (move.expand !== undefined) toggle(node)
  else if (move.collapse !== undefined) close(node)
}

// --- look
const ROW = 'flex min-h-6 items-center rounded-md text-sm text-ink outline-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'
const lines = computed(() => props.showLine !== false)
const rowClass = (node: TreeNode) => [ROW, props.blockNode ? ['w-full min-h-8', selectedSet.value.has(node.key) ? 'bg-primary-soft text-primary-ink' : 'hover:bg-surface-hover'] : 'w-fit max-w-full', node.disabled ? 'cursor-not-allowed text-ink-faint' : 'cursor-pointer']
const titleClass = (node: TreeNode) => ['min-w-0 break-words rounded-md px-1 py-0.5', !props.blockNode && selectedSet.value.has(node.key) ? 'bg-primary-soft text-primary-ink' : null, !props.blockNode && !node.disabled ? 'hover:bg-surface-hover' : null]
const ariaChecked = (node: TreeNode) => (checks.value.checked.has(node.key) ? 'true' : checks.value.half.has(node.key) ? 'mixed' : 'false')
</script>

<template>
  <div ref="root" class="i-tree" role="tree" :data-block="blockNode ? 'true' : undefined" @keydown="onKeydown">
    <div
      v-for="row in rows"
      :key="String(row.node.key)"
      role="treeitem"
      :class="rowClass(row.node)"
      :data-key="String(row.node.key)"
      :aria-level="row.level + 1"
      :aria-setsize="row.setSize"
      :aria-posinset="row.posInSet"
      :aria-expanded="canExpand(row.node) ? expandedSet.has(row.node.key) : undefined"
      :aria-selected="selectedSet.has(row.node.key) ? 'true' : 'false'"
      :aria-checked="checkable ? ariaChecked(row.node) : undefined"
      :aria-busy="loadingKeys.includes(row.node.key) ? 'true' : undefined"
      :aria-disabled="row.node.disabled ? 'true' : undefined"
      :tabindex="tabKey === row.node.key ? 0 : -1"
      @focusin="focusKey = row.node.key"
      @click="select(row.node, $event)"
    >
      <span v-for="n in row.level" :key="n" class="ml-3 w-3 shrink-0 self-stretch" :class="lines ? 'border-l border-border' : null" data-part="indent" aria-hidden="true" />
      <span class="flex size-6 shrink-0 items-center justify-center text-ink-faint" :data-leaf="canExpand(row.node) ? undefined : 'true'" data-part="switcher" @click.stop="toggle(row.node)">
        <svg v-if="loadingKeys.includes(row.node.key)" class="size-3.5 animate-spin motion-reduce:animate-none" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" role="img" :aria-label="config.t('ispa.tree.loading', 'Loading')" data-part="loading"><path d="M10 2.5a7.5 7.5 0 1 0 7.5 7.5" /></svg>
        <svg v-else-if="canExpand(row.node)" class="size-3.5 transition-transform duration-fast motion-reduce:transition-none" :class="expandedSet.has(row.node.key) ? 'rotate-90' : null" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg>
      </span>
      <span
        v-if="checkable"
        class="mr-1.5 flex size-4 shrink-0 items-center justify-center rounded-sm inset-ring"
        :class="ariaChecked(row.node) === 'false' ? 'inset-ring-border-strong' : 'bg-primary text-on-primary inset-ring-primary'"
        data-part="checkbox"
        @click.stop="check(row.node, $event)"
      >
        <svg v-if="ariaChecked(row.node) === 'true'" class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
        <svg v-else-if="ariaChecked(row.node) === 'mixed'" class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 10h10" /></svg>
      </span>
      <span :class="titleClass(row.node)" data-part="title"><slot name="title" v-bind="nodeInfo(row.node)">{{ row.node.title }}</slot></span>
    </div>
  </div>
</template>
