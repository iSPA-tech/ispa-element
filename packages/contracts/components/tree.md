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
    selectable: { type: boolean, default: true }
    loadData: { type: function, default: null }
    parentKeys: { type: object, default: null }
  slots: [title, empty]
  events: [update:expandedKeys, update:selectedKeys, update:checkedKeys, expand, select, check]
states: [collapsed, expanded, selected, checked, half-checked, loading, load-error, empty, disabled, focus-visible]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: move to the next or previous visible node, wraps: false }
  - { keys: [ArrowRight], action: 'on a closed parent: open it; on an open parent: move to its first child' }
  - { keys: [ArrowLeft], action: 'on an open parent: close it; on a child or a closed node: move to its parent' }
  - { keys: [Home, End], action: first and last visible node }
  - { keys: [Enter], action: 'select the focused node; with checkable and selectable false, check it' }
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
  ispa.tree.empty: No data
  ispa.tree.loadFailed: Could not load
  ispa.tree.retry: Retry
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Tree

A WAI-ARIA treeview: one tab stop, the arrow keys move between nodes, and rows carry
`aria-level`, `aria-setsize` and `aria-posinset`.

## Data

- `treeData`: `{ key, title, children, isLeaf, disabled }`. `fieldNames` renames them (`{ key: 'uuid', title: 'name', children: 'kids' }`).
- The `title` slot receives the data node (every field of it, with `key` and `title` set from `fieldNames`).
- `defaultExpandAll` opens every node when no `expandedKeys` are given.
- With no data the `empty` slot, or `ispa.tree.empty`, shows.

## State

- With `selectable` false nothing is selected and rows have no `aria-selected`; in a checkable tree a click on a row
  checks it.
- `expandedKeys`, `selectedKeys` and `checkedKeys` can each be bound with `v-model:expandedKeys` and so on, or left
  alone: the tree then keeps its own state.
- `select(selectedKeys, { selected, node, selectedNodes, event })`: clicking a selected node selects nothing.
- `check(checkedKeys, { checked, node, checkedNodes })`: checking a parent checks every node under it; a parent is
  checked when all its children are, and half checked when only some are. A disabled node, and everything under it, keeps
  its state when a parent is clicked; such a parent stays half checked until the disabled node is checked too, and a second
  click clears the nodes the first one set. A checked key that is not in `treeData` (its node is not loaded yet) stays in the list, unless
  `parentKeys` says that it stands under the node that is cleared: see "Checked keys that are not loaded". `unplacedKeys` in the information are
  the checked keys of which nothing says where they stand (Vue, React).
  A key that the server has deleted never gets a node, and the person cannot take it away. When the server refuses such keys, drop them when everything is loaded:
  `checkedKeys = checkedKeys.filter((key) => allKeys.has(key))`.
- `expand(expandedKeys, { expanded, node })`.
- `node` is the data node wrapped: its fields, `key`, `title` and `dataRef` (the data node itself, which
  a page can change).

## Loading

With `loadData(node)`, a node that has no children and is not `isLeaf: true` can be opened: the node shows a spinner and
`aria-busy`, and `loadData` is called once for it. The page puts the children into `treeData` when it has them. A node that
already has children is not loaded. If the promise is rejected the node closes again and its row shows "Could not load" with a Retry button. A node that loses its children when
the data is refreshed loads again.

In Blade, with `load-url` and a `name`, a key of `checked-keys` whose node is not loaded yet is posted from the start, also without a script; when the
node arrives, its own box decides. Without `load-url` a key without a node is not posted; without a `name` it is only in the list of the `check` event.

## Checked keys that are not loaded

A tree that loads its children holds saved keys whose nodes it does not have. It cannot know under which node such a key stands, and never drops one it does
not know. **Without `parentKeys`, clearing a parent that is not loaded leaves the saved keys under it checked, and they are sent again.** In a tree of
permissions that is a right which the person believes to be gone. `data-unplaced` on the tree is the number of these keys, and is not there when there are none.

`parentKeys` is the parent of each checked key that is not loaded, `{ 'books.write': 'books' }`. A parent that is not loaded either needs an entry too. With it:

- the parent shows as half checked before it is opened;
- a click that clears the parent, or a node above it, takes the key away. A key under a disabled node stays;
- a key without an entry, or one that leads to no node, stays and counts in `data-unplaced`. A key that the server has deleted is one of these;
- where a node is loaded, the tree itself counts and not the entry, so an old entry does no harm after a node was moved.

For permissions in Laravel, one query gives the entries, and only those of the checked keys go to the page:

```blade
<x-ispa::tree name="rights" checkable load-url="/rights/children" :tree-data="$roots"
  :checked-keys="$role->rights->pluck('id')->all()" :parent-keys="Right::pluck('parent_id', 'id')" />
```

```vue
<i-tree v-model:checked-keys="form.rights" checkable :tree-data="nodes" :load-data="load" :parent-keys="role.parentKeys" />
```

What the tree does not know, it cannot send or show:

- Checking a parent that is not loaded sends the key of the parent alone. It stands for everything under it, so the server gives the rights under it, or
  the page loads the node first. When the node loads, its children are checked.
- A disabled child that is not loaded is not known to be disabled: the server checks what a person may change.
- A page that filters `treeData` leaves nodes out. A parent whose remaining children are all checked is checked, and stands for the hidden ones too. Filter
  the tree for reading only, or send the keys of the leaves.

A page that must not save while something is uncertain gives `parentKeys` and holds the form back while the tree has `data-unplaced`.

In the HTML package and what builds on it, such a key is `<input type="hidden" data-part="unloaded" name="rights" value="books.write">`, in the `<li>` of its
parent, or directly in the tag when the parent is not known. The Svelte and Astro components write these from `parentKeys`. The page adds the box of the node
without `checked`: the tree gives it the state of the input.

## Keyboard

The tree reads keys only while a node itself has the focus. A field or a button in the `title` slot keeps its own keys.

## Lines and blocks

`showLine` draws a line down the left of each level. `blockNode` makes the row as wide as the tree.

## Expressive

No expressive effect of its own: the switcher follows the shorter preset durations under `data-motion="expressive"`.
