<!--
  What it does: Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
  How to use it: props treeData, fieldNames, blockNode, showLine, defaultExpandAll, expandedKeys, selectedKeys, checkedKeys, checkable, selectable, loadData, parentKeys; slots title, empty; events update:expandedKeys, update:selectedKeys, update:checkedKeys, expand, select, check.
  Footprint: fluid, height rows of 24px, 32px with block nodes.
  Needs: none.
  Docs: https://element.ispa.tech/components/tree
-->
<script setup lang="ts">
import { allExpandableKeys, buildTree, checkInfo, flattenTree, recipeClasses, toggleCheck, treeNavigate, treeNodeFlags, treeNodeRecipe, type TreeFieldNames, type TreeKey, type TreeNode, type TreeParents, unloadedKeys } from '@ispa-tech/element-core'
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
  /** `false`: nothing is selected, and in a checkable tree a click on a row checks it. */
  selectable: { type: Boolean, default: true },
  loadData: { type: Function as PropType<((node: DataNode) => Promise<unknown> | void) | null>, default: null },
  /** The parent of each checked key whose node is not loaded: with it, such a key goes when the parent is unchecked. */
  parentKeys: { type: Object as PropType<TreeParents | null>, default: null },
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
const checks = computed(() => checkInfo(tree.value, checkedList.value, props.parentKeys ?? undefined))
/** The checked keys of which nothing tells under which node they stand. */
const unplaced = (keys: readonly TreeKey[]) => [...unloadedKeys(tree.value, keys, props.parentKeys ?? undefined)].filter(([, node]) => !node).map(([key]) => key)
const unplacedCount = computed(() => (props.checkable && unplaced(checkedList.value).length) || undefined)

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
const failedKeys = ref<TreeKey[]>([])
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
  failedKeys.value = failedKeys.value.filter((k) => k !== node.key)
  try {
    await props.loadData(nodeInfo(node))
    // Only a node that came back empty is remembered: one that loses its children in a later refresh loads again.
    if (!byKey.value.get(String(node.key))?.children.length) loadedKeys.add(node.key)
  } catch {
    // A node that could not load closes again, says so on its row, and a second try loads again.
    failedKeys.value = [...failedKeys.value, node.key]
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
  if (node.disabled || !props.selectable) return
  const selected = !selectedSet.value.has(node.key)
  const next = selected ? [node.key] : []
  selectedInner.value = next
  emit('update:selectedKeys', next)
  emit('select', next, { selected, node: nodeInfo(node), selectedNodes: nodesOf(next), event })
}
function check(node: TreeNode, event: Event) {
  if (node.disabled) return
  const next = toggleCheck(tree.value, checkedList.value, node, props.parentKeys ?? undefined)
  checkedInner.value = next
  emit('update:checkedKeys', next)
  emit('check', next, { checked: next.includes(node.key), node: nodeInfo(node), checkedNodes: nodesOf(next), unplacedKeys: unplaced(next), event })
}

function press(node: TreeNode, event: Event) {
  if (props.checkable && !props.selectable) check(node, event)
  else select(node, event)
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
    else press(node, event)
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
const lines = computed(() => props.showLine !== false)
const ariaChecked = (node: TreeNode) => (checks.value.checked.has(node.key) ? 'true' : checks.value.half.has(node.key) ? 'mixed' : 'false')
// The classes are the recipe's, shared with the compiled CSS.
const views = computed(() =>
  rows.value.map((row) => ({
    ...row,
    look: recipeClasses(treeNodeRecipe, treeNodeFlags({ block: props.blockNode, selected: selectedSet.value.has(row.node.key), disabled: row.node.disabled, lines: lines.value, ticked: ariaChecked(row.node) !== 'false', open: expandedSet.value.has(row.node.key) })),
  })),
)
</script>

<template>
  <div v-if="!views.length" class="i-tree px-1 py-2 text-sm text-ink-muted" data-part="empty"><slot name="empty">{{ config.t('ispa.tree.empty', 'No data') }}</slot></div>
  <div v-else ref="root" class="i-tree" role="tree" :data-block="blockNode ? 'true' : undefined" :data-unplaced="unplacedCount" @keydown="onKeydown">
    <div
      v-for="row in views"
      :key="String(row.node.key)"
      role="treeitem"
      :class="row.look.root"
      :data-key="String(row.node.key)"
      :aria-level="row.level + 1"
      :aria-setsize="row.setSize"
      :aria-posinset="row.posInSet"
      :aria-expanded="canExpand(row.node) ? expandedSet.has(row.node.key) : undefined"
      :aria-selected="selectable ? (selectedSet.has(row.node.key) ? 'true' : 'false') : undefined"
      :aria-checked="checkable ? ariaChecked(row.node) : undefined"
      :aria-busy="loadingKeys.includes(row.node.key) ? 'true' : undefined"
      :aria-disabled="row.node.disabled ? 'true' : undefined"
      :tabindex="tabKey === row.node.key ? 0 : -1"
      @focusin="focusKey = row.node.key"
      @click="press(row.node, $event)"
    >
      <span v-for="n in row.level" :key="n" :class="row.look.parts.indent" data-part="indent" aria-hidden="true" />
      <span :class="row.look.parts.switcher" :data-leaf="canExpand(row.node) ? undefined : 'true'" data-part="switcher" @click.stop="toggle(row.node)">
        <svg v-if="loadingKeys.includes(row.node.key)" :class="row.look.parts.loading" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" role="img" :aria-label="config.t('ispa.tree.loading', 'Loading')" data-part="loading"><path d="M10 2.5a7.5 7.5 0 1 0 7.5 7.5" /></svg>
        <svg v-else-if="canExpand(row.node)" :class="row.look.parts.chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg>
      </span>
      <span
        v-if="checkable"
        :class="row.look.parts.checkbox"
        data-part="checkbox"
        @click.stop="check(row.node, $event)"
      >
        <svg v-if="ariaChecked(row.node) === 'true'" :class="row.look.parts.mark" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
        <svg v-else-if="ariaChecked(row.node) === 'mixed'" :class="row.look.parts.mark" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 10h10" /></svg>
      </span>
      <span :class="row.look.parts.title" data-part="title"><slot name="title" v-bind="nodeInfo(row.node)">{{ row.node.title }}</slot></span>
      <span v-if="failedKeys.includes(row.node.key) && !loadingKeys.includes(row.node.key)" :class="row.look.parts['load-error']" role="status" data-part="load-error">
        {{ config.t('ispa.tree.loadFailed', 'Could not load') }}
        <button type="button" :class="row.look.parts.retry" data-part="retry" @click.stop="toggle(row.node)">{{ config.t('ispa.tree.retry', 'Retry') }}</button>
      </span>
    </div>
  </div>
</template>
