---
id: tree
status: beta
summary: Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
anatomy: [root, node, indent, switcher, checkbox, title, loading]
api:
  props:
    treeData: { type: array, default: [] }
    fieldNames: { type: object, default: {} }
    blockNode: { type: boolean, default: false }
    showLine: { type: boolean | object, default: false }
    defaultExpandAll: { type: boolean, default: false }
    expandedKeys: { type: array, default: null }
    selectedKeys: { type: array, default: null }
    checkedKeys: { type: array, default: null }
    checkable: { type: boolean, default: false }
    loadData: { type: function, default: null }
  slots: [title]
  events: [update:expandedKeys, update:selectedKeys, update:checkedKeys, expand, select, check]
states: [collapsed, expanded, selected, checked, half-checked, loading, disabled, focus-visible]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: move to the next or previous visible node, wraps: false }
  - { keys: [ArrowRight], action: 'on a closed parent: open it; on an open parent: move to its first child' }
  - { keys: [ArrowLeft], action: 'on an open parent: close it; on a child or a closed node: move to its parent' }
  - { keys: [Home, End], action: first and last visible node }
  - { keys: [Enter], action: select the focused node }
  - { keys: [Space], action: 'toggle the check of the focused node; without checkable, select it' }
  - { keys: [Tab], action: 'one tab stop for the whole tree: the focused node' }
aria:
  role: tree
  item_role: treeitem
  attributes: [aria-expanded, aria-selected, aria-checked, aria-level, aria-setsize, aria-posinset, aria-busy, aria-disabled, aria-label, aria-labelledby, aria-multiselectable]
motion:
  - part: switcher
    property: [transform]
    duration: fast
    curve: standard
    reduced: turns at once
footprint: { width: fluid, height: 'rows of 24px, 32px with block nodes' }
strings:
  ispa.tree.loading: Loading
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-tree
  props: { treeData: treeData, fieldNames: fieldNames, blockNode: blockNode, showLine: showLine, defaultExpandAll: defaultExpandAll, expandedKeys: expandedKeys, selectedKeys: selectedKeys, checkedKeys: checkedKeys, checkable: checkable, loadData: loadData }
  events: { select: select, check: check, expand: expand }
  slots: { title: title }
  unsupported: [showIcon, icon, draggable, checkStrictly, multiple, defaultExpandedKeys, defaultSelectedKeys, defaultCheckedKeys, autoExpandParent, filterTreeNode, switcherIcon, titleRender, height, virtual, selectable, loadedKeys, replaceFields, disabled]
---

# Tree

The ant-design `a-tree`, as a WAI-ARIA treeview: one tab stop, the arrow keys move between nodes, and rows carry
`aria-level`, `aria-setsize` and `aria-posinset`.

## Data

- `treeData`: `{ key, title, children, isLeaf, disabled }`. `fieldNames` renames them (`{ key: 'uuid', title: 'name', children: 'kids' }`).
- The `title` slot receives the data node (every field of it, with `key` and `title` set from `fieldNames`).
- `defaultExpandAll` opens every node when no `expandedKeys` are given.

## State

- `expandedKeys`, `selectedKeys` and `checkedKeys` can each be bound with `v-model:expandedKeys` and so on, or left
  alone: the tree then keeps its own state.
- `select(selectedKeys, { selected, node, selectedNodes, event })`: clicking a selected node selects nothing, as in ant-design.
- `check(checkedKeys, { checked, node, checkedNodes })`: checking a parent checks every node under it; a parent is
  checked when all its children are, and half checked when only some are.
- `expand(expandedKeys, { expanded, node })`.
- `node` is the data node wrapped as ant-design does: its fields, `key`, `title` and `dataRef` (the data node itself, which
  a page can change).

## Loading

With `loadData(node)`, a node that has no children and is not `isLeaf: true` can be opened: the node shows a spinner and
`aria-busy`, and `loadData` is called once for it. The page puts the children into `treeData` when it has them. A node that
already has children is not loaded. If the promise is rejected the node closes again.

## Lines and blocks

`showLine` draws a line down the left of each level. `blockNode` makes the row as wide as the tree.

## Expressive

No expressive effect of its own: the switcher follows the shorter preset durations under `data-motion="expressive"`.
