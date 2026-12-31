'use client'

/*
 * What it does: Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
 * Needs: @ispa-tech/element-css/tree.css and tree-node.css and, once per page, tokens.css.
 * Docs: https://element.ispa.tech/components/tree
 */
import {
  allExpandableKeys, bemClasses, buildTree, checkInfo, flattenTree, toggleCheck, treeNavigate, treeNodeFlags, treeNodeRecipe, treeRecipe,
  type TreeFieldNames, type TreeKey, type TreeNode, type TreeParents, unloadedKeys,
} from '@ispa-tech/element-core'
import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

/** A node as callbacks and `renderTitle` get it: the data fields, its state and the data node itself as `dataRef`. */
export interface ITreeNodeInfo {
  [field: string]: any
  key: TreeKey
  title: any
  dataRef: any
  expanded: boolean
  selected: boolean
  checked: boolean
  loading: boolean
}
export interface ITreeExpandInfo {
  expanded: boolean
  node: ITreeNodeInfo
}
export interface ITreeSelectInfo {
  selected: boolean
  node: ITreeNodeInfo
  selectedNodes: ITreeNodeInfo[]
  event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>
}
export interface ITreeCheckInfo {
  checked: boolean
  node: ITreeNodeInfo
  checkedNodes: ITreeNodeInfo[]
  /** The checked keys without a node, of which `parentKeys` does not say where they stand. They stay checked whatever is unchecked. */
  unplacedKeys?: TreeKey[]
  event: MouseEvent<HTMLSpanElement> | KeyboardEvent<HTMLDivElement>
}

export interface ITreeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  /** `{ key, title, children, isLeaf, disabled }`. A change shows only with a new array. */
  treeData?: unknown[]
  fieldNames?: TreeFieldNames
  blockNode?: boolean
  showLine?: boolean | { showLeafIcon?: boolean }
  /** Open every parent of the first data the tree gets. */
  defaultExpandAll?: boolean
  /** Each of the three key lists is the page's or, when it is left out, kept here. */
  expandedKeys?: TreeKey[]
  selectedKeys?: TreeKey[]
  checkedKeys?: TreeKey[]
  checkable?: boolean
  /** Called once when a node without children opens. The node closes again when the promise is rejected. */
  loadData?: (node: ITreeNodeInfo) => Promise<unknown> | void
  /** The parent of each checked key whose node is not loaded: with it, such a key goes when the parent is unchecked. */
  parentKeys?: TreeParents
  onExpand?: (keys: TreeKey[], info: ITreeExpandInfo) => void
  onSelect?: (keys: TreeKey[], info: ITreeSelectInfo) => void
  onCheck?: (keys: TreeKey[], info: ITreeCheckInfo) => void
  renderTitle?: (node: ITreeNodeInfo) => ReactNode
  /** Shown while there are no nodes; "No data" when left out. */
  empty?: ReactNode
}

const NO_DATA: unknown[] = []
const NO_NAMES: TreeFieldNames = {}

export function ITree({
  treeData = NO_DATA, fieldNames = NO_NAMES, blockNode = false, showLine = false, defaultExpandAll = false, expandedKeys, selectedKeys, checkedKeys,
  checkable = false, loadData, parentKeys, onExpand, onSelect, onCheck, renderTitle, empty, className, onKeyDown, ...rest
}: ITreeProps) {
  const { t } = useIspaConfig()
  const root = useRef<HTMLDivElement>(null)
  const tree = useMemo(() => buildTree(treeData, fieldNames), [treeData, fieldNames])
  const byKey = useMemo(() => {
    const map = new Map<string, TreeNode>()
    const walk = (list: TreeNode[]) => list.forEach((n) => (map.set(String(n.key), n), walk(n.children)))
    walk(tree)
    return map
  }, [tree])

  const [expandedInner, setExpandedInner] = useState<{ keys: TreeKey[]; seeded: boolean }>({ keys: [], seeded: false })
  const [selectedInner, setSelectedInner] = useState<TreeKey[]>([])
  const [checkedInner, setCheckedInner] = useState<TreeKey[]>([])
  const [loadingKeys, setLoadingKeys] = useState<TreeKey[]>([])
  const [focusKey, setFocusKey] = useState<TreeKey | null>(null)

  // `defaultExpandAll` applies once, to the first data the tree gets. Set while rendering, so the server draws it too.
  if (!expandedInner.seeded && tree.length)
    setExpandedInner({ seeded: true, keys: defaultExpandAll && expandedKeys === undefined ? allExpandableKeys(tree) : expandedInner.keys })

  const expandedList = expandedKeys ?? expandedInner.keys
  const selectedList = selectedKeys ?? selectedInner
  const checkedList = checkedKeys ?? checkedInner
  const expandedSet = new Set(expandedList)
  const selectedSet = new Set(selectedList)
  const checks = useMemo(() => checkInfo(tree, checkedList, parentKeys), [tree, checkedList, parentKeys])
  const unplaced = (keys: readonly TreeKey[]) => [...unloadedKeys(tree, keys, parentKeys)].filter(([, node]) => !node).map(([key]) => key)
  const sets = { expanded: expandedSet, selected: selectedSet, checked: checks.checked, loading: new Set(loadingKeys) }

  // What a load reads when it ends, which can be many renders after it began.
  const now = { expandedList, byKey, sets, expandedKeys, onExpand }
  const latest = useRef(now)
  const mounted = useRef(true)
  useEffect(() => void (latest.current = now))
  useEffect(() => {
    mounted.current = true
    return () => void (mounted.current = false)
  }, [])

  // A node is a parent when it has children, or when it can load them (`loadData`, or `isLeaf: false`).
  const canExpand = (node: TreeNode) => node.children.length > 0 || (!node.isLeaf && (loadData !== undefined || (node.raw as ITreeNodeInfo).isLeaf === false))
  const rows = flattenTree(tree, expandedSet)

  const nodeInfo = (node: TreeNode, state = sets): ITreeNodeInfo => ({
    ...(node.raw as Record<string, unknown>),
    key: node.key,
    title: node.title,
    dataRef: node.raw,
    expanded: state.expanded.has(node.key),
    selected: state.selected.has(node.key),
    checked: state.checked.has(node.key),
    loading: state.loading.has(node.key),
  })
  const nodesOf = (list: readonly TreeKey[], state = sets) =>
    list.map((k) => byKey.get(String(k))).filter((n): n is TreeNode => !!n).map((n) => nodeInfo(n, state))

  // --- expanding and loading
  const loaded = useRef(new Set<TreeKey>())
  useEffect(() => loaded.current.forEach((key) => byKey.get(String(key))?.children.length && loaded.current.delete(key)), [byKey])
  /** Returns the sets as they are after the change, for the node information. */
  function setExpanded(next: TreeKey[], node: TreeNode, expanded: boolean) {
    const current = latest.current
    // Keys the page holds change when the page renders again.
    const state = current.expandedKeys === undefined ? { ...current.sets, expanded: new Set(next) } : current.sets
    if (current.expandedKeys === undefined) latest.current = { ...current, expandedList: next, sets: state }
    setExpandedInner({ seeded: true, keys: next })
    current.onExpand?.(next, { expanded, node: nodeInfo(node, state) })
    return state
  }
  const without = (key: TreeKey) => latest.current.expandedList.filter((k) => k !== key)
  async function open(node: TreeNode) {
    latest.current = now
    const state = setExpanded([...expandedList, node.key], node, true)
    if (!loadData || node.isLeaf || node.children.length || loaded.current.has(node.key)) return
    setLoadingKeys((keys) => [...keys, node.key])
    const busy = { ...state, loading: new Set([...state.loading, node.key]) }
    latest.current = { ...latest.current, sets: busy }
    try {
      await loadData(nodeInfo(node, busy))
      // Only a node that came back empty is remembered: one that loses its children in a later refresh loads again.
      if (!latest.current.byKey.get(String(node.key))?.children.length) loaded.current.add(node.key)
    } catch {
      // A node that could not load closes again, so a second click tries again.
      if (mounted.current) setExpanded(without(node.key), node, false)
    } finally {
      setLoadingKeys((keys) => keys.filter((k) => k !== node.key))
    }
  }
  function close(node: TreeNode) {
    latest.current = now
    setExpanded(without(node.key), node, false)
  }
  function toggle(node: TreeNode) {
    if (!canExpand(node) || loadingKeys.includes(node.key)) return
    if (expandedSet.has(node.key)) close(node)
    else void open(node)
  }

  // --- selecting and checking
  function select(node: TreeNode, event: ITreeSelectInfo['event']) {
    if (node.disabled) return
    const selected = !selectedSet.has(node.key)
    const next = selected ? [node.key] : []
    const state = selectedKeys === undefined ? { ...sets, selected: new Set(next) } : sets
    setSelectedInner(next)
    onSelect?.(next, { selected, node: nodeInfo(node, state), selectedNodes: nodesOf(next, state), event })
  }
  function check(node: TreeNode, event: ITreeCheckInfo['event']) {
    if (node.disabled) return
    const next = toggleCheck(tree, checkedList, node, parentKeys)
    const state = checkedKeys === undefined ? { ...sets, checked: checkInfo(tree, next, parentKeys).checked } : sets
    setCheckedInner(next)
    onCheck?.(next, { checked: next.includes(node.key), node: nodeInfo(node, state), checkedNodes: nodesOf(next, state), unplacedKeys: unplaced(next), event })
  }
  /** A click on a control of the row itself does not select the row. */
  const own = (event: SyntheticEvent, act: () => void) => {
    event.stopPropagation()
    act()
  }

  // --- the keyboard: one tab stop that follows the focus
  const visible = rows.map((r) => r.node.key)
  const tabKey = focusKey !== null && visible.includes(focusKey) ? focusKey : (selectedList.find((k) => visible.includes(k)) ?? visible[0])
  function moveFocus(key: TreeKey) {
    setFocusKey(key)
    ;[...(root.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])].find((el) => el.dataset.key === String(key))?.focus()
  }
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (event.altKey || event.ctrlKey || event.metaKey) return
    // Keys typed in a control inside a title (a field, a button) are that control's.
    const el = event.target as HTMLElement
    const node = el.getAttribute('role') === 'treeitem' ? byKey.get(el.dataset.key ?? '') : undefined
    if (!node) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (event.key === ' ' && checkable) check(node, event)
      else select(node, event)
      return
    }
    const move = treeNavigate(rows, node.key, event.key, expandedSet, canExpand)
    if (!move) return
    event.preventDefault()
    if (move.focus !== undefined) moveFocus(move.focus)
    else if (move.expand !== undefined) toggle(node)
    else if (move.collapse !== undefined) close(node)
  }

  // A tree role without tree items is an error for a screen reader, so the text stands alone.
  if (!tree.length)
    return (
      <div {...rest} ref={root} className={cx(bemClasses(treeRecipe).parts.empty, className)} data-part="empty">
        {empty ?? t('ispa.tree.empty', 'No data')}
      </div>
    )
  return (
    <div
      role="tree"
      {...rest}
      ref={root}
      className={[bemClasses(treeRecipe).root, className].filter(Boolean).join(' ')}
      data-block={blockNode ? 'true' : undefined}
      data-unplaced={(checkable && unplaced(checkedList).length) || undefined}
      onKeyDown={keyDown}
    >
      {rows.map(({ node, level, setSize, posInSet }) => {
        const state = checks.checked.has(node.key) ? 'true' : checks.half.has(node.key) ? 'mixed' : 'false'
        const flags = treeNodeFlags({ block: blockNode, selected: selectedSet.has(node.key), disabled: node.disabled, lines: showLine !== false, ticked: state !== 'false', open: expandedSet.has(node.key) })
        const look = bemClasses(treeNodeRecipe, flags)
        const loading = loadingKeys.includes(node.key)
        const parent = canExpand(node)
        return (
          <div
            key={String(node.key)}
            role="treeitem"
            className={look.root}
            data-key={String(node.key)}
            aria-level={level + 1}
            aria-setsize={setSize}
            aria-posinset={posInSet}
            aria-expanded={parent ? expandedSet.has(node.key) : undefined}
            aria-selected={selectedSet.has(node.key)}
            aria-checked={checkable ? state : undefined}
            aria-busy={loading || undefined}
            aria-disabled={node.disabled || undefined}
            tabIndex={tabKey === node.key ? 0 : -1}
            onFocus={() => setFocusKey(node.key)}
            onClick={(event) => select(node, event)}
          >
            {Array.from({ length: level }, (_, i) => (
              <span key={i} className={look.parts.indent} data-part="indent" aria-hidden="true" />
            ))}
            <span className={look.parts.switcher} data-leaf={parent ? undefined : 'true'} data-part="switcher" onClick={(event) => own(event, () => toggle(node))}>
              {loading ? (
                <svg className={look.parts.loading} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" role="img" aria-label={t('ispa.tree.loading', 'Loading')} data-part="loading">
                  <path d="M10 2.5a7.5 7.5 0 1 0 7.5 7.5" />
                </svg>
              ) : parent ? (
                <svg className={look.parts.chevron} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 5l5 5-5 5" />
                </svg>
              ) : null}
            </span>
            {checkable && (
              <span className={look.parts.checkbox} data-part="checkbox" onClick={(event) => own(event, () => check(node, event))}>
                {state === 'true' ? (
                  <svg className={look.parts.mark} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 10.5l4 4 8-9" />
                  </svg>
                ) : state === 'mixed' ? (
                  <svg className={look.parts.mark} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M5 10h10" />
                  </svg>
                ) : null}
              </span>
            )}
            <span className={look.parts.title} data-part="title">
              {renderTitle ? renderTitle(nodeInfo(node)) : (node.title as ReactNode)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
