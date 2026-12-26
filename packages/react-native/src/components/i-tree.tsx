import { allExpandableKeys, buildTree, checkInfo, flattenTree, toggleCheck, type TreeFieldNames, type TreeKey, type TreeNode } from '@ispa-tech/element-core/tree'
import { memo, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Animated, FlatList, I18nManager, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { CheckMark } from '../foundation/check-mark'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { useAnimatedTo } from '../foundation/motion'
import { Ring } from '../foundation/ring'
import { Content } from '../foundation/text'
import { FocusRing, Touch } from '../foundation/touch'
import { textStyle } from '../theme/theme'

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
  event: GestureResponderEvent
}
export interface ITreeCheckInfo {
  checked: boolean
  node: ITreeNodeInfo
  checkedNodes: ITreeNodeInfo[]
  event: GestureResponderEvent
}

export interface ITreeProps {
  /** `{ key, title, children, isLeaf, disabled }`. A change shows only with a new array. */
  treeData?: unknown[]
  fieldNames?: TreeFieldNames
  /** The colour of a selected or pressed row is as wide as the tree. */
  blockNode?: boolean
  showLine?: boolean | { showLeafIcon?: boolean }
  /** Open every parent of the first data the tree gets. */
  defaultExpandAll?: boolean
  /** Each of the three key lists is the app's or, when it is left out, kept here. */
  expandedKeys?: TreeKey[]
  selectedKeys?: TreeKey[]
  checkedKeys?: TreeKey[]
  /** With `onSelect`, the checkbox is a control of its own. Without it, a press on the row checks. */
  checkable?: boolean
  /** Called once when a node without children opens. The node closes again when the promise is rejected. */
  loadData?: (node: ITreeNodeInfo) => Promise<unknown> | void
  onExpand?: (keys: TreeKey[], info: ITreeExpandInfo) => void
  onSelect?: (keys: TreeKey[], info: ITreeSelectInfo) => void
  onCheck?: (keys: TreeKey[], info: ITreeCheckInfo) => void
  /** Keep the function outside the component, or in a `useCallback`: a new one draws every row again. */
  renderTitle?: (node: ITreeNodeInfo) => ReactNode
  /**
   * The rows scroll by themselves in the height that the parent gives, and only those near the ones in sight are drawn. For a long tree, in a
   * parent with a height of its own and not in a `ScrollView` that goes up and down.
   */
  scrolls?: boolean
  accessibilityLabel?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

const NO_DATA: unknown[] = []
const NO_NAMES: TreeFieldNames = {}
// A level moves a row this far; deeper than the last one it stays, so that a title keeps some width.
const INDENT = 20
const MAX_INDENT = 5

const infoOf = (node: TreeNode, expanded: boolean, selected: boolean, checked: boolean, loading: boolean): ITreeNodeInfo => ({
  ...(node.raw as Record<string, unknown>),
  key: node.key,
  title: node.title,
  dataRef: node.raw,
  expanded,
  selected,
  checked,
  loading,
})

function Chevron({ open }: { open: boolean }) {
  const { theme } = useIspaConfig()
  const turn = useAnimatedTo(open ? 1 : 0)
  const rtl = I18nManager.isRTL
  return (
    <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', rtl ? '-90deg' : '90deg'] }) }] }}>
      <IIcon icon={rtl ? icons.chevronLeft : icons.chevronRight} size={18} color={theme.colors.inkMuted} />
    </Animated.View>
  )
}

interface RowProps extends Required<Pick<ITreeProps, 'checkable' | 'blockNode'>>, Pick<ITreeProps, 'renderTitle'> {
  node: TreeNode
  level: number
  open: boolean
  selected: boolean
  checked: boolean | 'mixed'
  loading: boolean
  parent: boolean
  rowChecks: boolean
  lines: boolean
  /** What a press does now. The row reads it when it is pressed, so that a new callback of the app does not draw it again. */
  on: RefObject<{
    toggle: (node: TreeNode) => Promise<void>
    select: (node: TreeNode, event: GestureResponderEvent) => void
    check: (node: TreeNode, event: GestureResponderEvent) => void
  }>
}

/** One row. A press draws again only the rows for which one of these is another one than before. */
const Row = memo(function Row({ node, level, open, selected, checked, loading, parent, checkable, rowChecks, blockNode, lines, renderTitle, on }: RowProps) {
  const { theme, t } = useIspaConfig()
  const c = theme.colors
  const depth = Math.min(level, MAX_INDENT)
  const content = renderTitle ? renderTitle(infoOf(node, open, selected, checked === true, loading)) : (node.title as ReactNode)
  const name = !renderTitle && (typeof node.title === 'string' || typeof node.title === 'number') ? String(node.title) : undefined
  const ink = node.disabled ? c.inkFaint : selected ? c.primaryInk : c.ink
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, blockNode && selected && { backgroundColor: c.primarySoft, borderRadius: 6 }]}>
      {lines &&
        Array.from({ length: depth }, (_, i) => (
          <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, start: i * INDENT + 24, width: 1, backgroundColor: c.border, pointerEvents: 'none' }} />
        ))}
      <View style={{ width: depth * INDENT }} />
      {parent ? (
        <Touch
          onPress={() => void on.current.toggle(node)}
          accessibilityRole="button"
          accessibilityLabel={loading ? t('ispa.tree.loading', 'Loading') : open ? t('ispa.table.collapse', 'Collapse row') : t('ispa.table.expand', 'Expand row')}
          accessibilityHint={name}
          accessibilityState={{ expanded: open, busy: loading || undefined }}
        >
          {({ active, focused }) => (
            <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
              {active && <View style={{ position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: c.ink, opacity: 0.08 }} />}
              {loading ? <Ring size={16} color={c.primaryInk} /> : <Chevron open={open} />}
              <FocusRing visible={focused} radius={24} gap={-4} />
            </View>
          )}
        </Touch>
      ) : (
        <View style={{ width: 48 }} />
      )}
      {checkable && !rowChecks && (
        <Touch
          onPress={(event) => on.current.check(node, event)}
          disabled={node.disabled}
          accessibilityRole="checkbox"
          accessibilityLabel={name ?? String(node.key)}
          accessibilityState={{ checked, disabled: node.disabled || undefined }}
        >
          {({ active, focused }) => (
            <View style={{ width: 48, alignItems: 'center' }}>
              <CheckMark checked={checked} disabled={node.disabled} active={active} focused={focused} />
            </View>
          )}
        </Touch>
      )}
      <Touch
        onPress={(event) => (rowChecks ? on.current.check(node, event) : on.current.select(node, event))}
        disabled={node.disabled}
        style={{ flex: 1 }}
        accessibilityRole={rowChecks ? 'checkbox' : 'button'}
        accessibilityLabel={name}
        accessibilityState={{ disabled: node.disabled || undefined, expanded: parent ? open : undefined, ...(rowChecks ? { checked } : { selected }) }}
      >
        {({ active, focused }) => (
          <View style={{ paddingVertical: 4, alignItems: blockNode ? 'stretch' : 'flex-start' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                maxWidth: '100%',
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                // A selected block row is coloured as a whole, around the arrow too.
                backgroundColor: selected && !blockNode ? c.primarySoft : 'transparent',
              }}
            >
              {active && <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderRadius: 6, backgroundColor: c.ink, opacity: 0.06 }} />}
              {rowChecks && (
                <View style={{ marginEnd: 10 }}>
                  <CheckMark checked={checked} disabled={node.disabled} active={active} />
                </View>
              )}
              <View style={{ flexShrink: 1 }}>
                <Content style={textStyle(theme, 16, { color: ink })}>{content}</Content>
              </View>
            </View>
            <FocusRing visible={focused} radius={6} gap={-4} />
          </View>
        )}
      </Touch>
    </View>
  )
})

/**
 * Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
 * A press on the arrow opens a node, a press on the rest of its row selects or checks it.
 * It is as high as its rows; a long tree `scrolls`.
 *
 * Contract: packages/contracts/components/tree.md
 */
export function ITree({
  treeData = NO_DATA, fieldNames = NO_NAMES, blockNode = false, showLine = false, defaultExpandAll = false, expandedKeys, selectedKeys, checkedKeys,
  checkable = false, loadData, onExpand, onSelect, onCheck, renderTitle, scrolls = false, accessibilityLabel, style, testID,
}: ITreeProps) {
  const tree = useMemo(() => buildTree(treeData, fieldNames), [treeData, fieldNames])
  const byKey = useMemo(() => {
    const map = new Map<TreeKey, TreeNode>()
    const walk = (list: TreeNode[]) => list.forEach((n) => (map.set(n.key, n), walk(n.children)))
    walk(tree)
    return map
  }, [tree])

  const [expandedInner, setExpandedInner] = useState<{ keys: TreeKey[]; seeded: boolean }>({ keys: [], seeded: false })
  const [selectedInner, setSelectedInner] = useState<TreeKey[]>([])
  const [checkedInner, setCheckedInner] = useState<TreeKey[]>([])
  const [loadingKeys, setLoadingKeys] = useState<TreeKey[]>([])

  // `defaultExpandAll` applies once, to the first data the tree gets.
  if (!expandedInner.seeded && tree.length)
    setExpandedInner({ seeded: true, keys: defaultExpandAll && expandedKeys === undefined ? allExpandableKeys(tree) : expandedInner.keys })

  const expandedList = expandedKeys ?? expandedInner.keys
  const selectedList = selectedKeys ?? selectedInner
  const checkedList = checkedKeys ?? checkedInner
  const expandedSet = new Set(expandedList)
  const selectedSet = new Set(selectedList)
  const checks = useMemo(() => checkInfo(tree, checkedList), [tree, checkedList])
  const sets = { expanded: expandedSet, selected: selectedSet, checked: checks.checked, loading: new Set(loadingKeys) }

  // What a load reads when it ends and a row when it is pressed, which can be many renders after they began.
  const latest = useRef({ expandedList, byKey, expandedKeys, onExpand, toggle, select, check })
  useEffect(() => void (latest.current = { expandedList, byKey, expandedKeys, onExpand, toggle, select, check }))
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => void (mounted.current = false)
  }, [])
  // Nodes that came back from a load without children. One that has children again loads again when it loses them.
  const loaded = useRef(new Set<TreeKey>())
  useEffect(() => loaded.current.forEach((key) => byKey.get(key)?.children.length && loaded.current.delete(key)), [byKey])

  // A node is a parent when it has children, or when it can load them (`loadData`, or `isLeaf: false`).
  const canExpand = (node: TreeNode) => node.children.length > 0 || (!node.isLeaf && (loadData !== undefined || (node.raw as ITreeNodeInfo).isLeaf === false))

  const nodeInfo = (node: TreeNode, state = sets) =>
    infoOf(node, state.expanded.has(node.key), state.selected.has(node.key), state.checked.has(node.key), state.loading.has(node.key))
  const nodesOf = (list: readonly TreeKey[], state = sets) => list.flatMap((key) => (byKey.has(key) ? [nodeInfo(byKey.get(key)!, state)] : []))

  function setExpanded(node: TreeNode, expanded: boolean) {
    const now = latest.current
    const rest = now.expandedList.filter((key) => key !== node.key)
    const next = expanded ? [...rest, node.key] : rest
    if (now.expandedKeys === undefined) latest.current = { ...now, expandedList: next }
    setExpandedInner({ seeded: true, keys: next })
    // Keys that the app holds change when the app renders again.
    now.onExpand?.(next, { expanded, node: { ...nodeInfo(node), ...(now.expandedKeys === undefined && { expanded }) } })
  }
  async function toggle(node: TreeNode) {
    if (loadingKeys.includes(node.key)) return
    const open = !expandedSet.has(node.key)
    setExpanded(node, open)
    if (!open || !loadData || node.isLeaf || node.children.length || loaded.current.has(node.key)) return
    setLoadingKeys((keys) => [...keys, node.key])
    try {
      await loadData({ ...nodeInfo(node), expanded: true, loading: true })
      if (!latest.current.byKey.get(node.key)?.children.length) loaded.current.add(node.key)
    } catch {
      // A node that could not load closes again, so another press tries again.
      if (mounted.current) setExpanded(node, false)
    } finally {
      if (mounted.current) setLoadingKeys((keys) => keys.filter((key) => key !== node.key))
    }
  }

  function select(node: TreeNode, event: GestureResponderEvent) {
    const selected = !selectedSet.has(node.key)
    const next = selected ? [node.key] : []
    const state = selectedKeys === undefined ? { ...sets, selected: new Set(next) } : sets
    setSelectedInner(next)
    onSelect?.(next, { selected, node: nodeInfo(node, state), selectedNodes: nodesOf(next, state), event })
  }
  function check(node: TreeNode, event: GestureResponderEvent) {
    const next = toggleCheck(tree, checkedList, node)
    const state = checkedKeys === undefined ? { ...sets, checked: checkInfo(tree, next).checked } : sets
    setCheckedInner(next)
    onCheck?.(next, { checked: next.includes(node.key), node: nodeInfo(node, state), checkedNodes: nodesOf(next, state), event })
  }

  const rows = flattenTree(tree, expandedSet)
  const draw = ({ node, level }: (typeof rows)[number]) => (
    <Row
      key={node.key}
      node={node}
      level={level}
      open={expandedSet.has(node.key)}
      selected={selectedSet.has(node.key)}
      checked={checks.half.has(node.key) ? 'mixed' : checks.checked.has(node.key)}
      loading={loadingKeys.includes(node.key)}
      parent={canExpand(node)}
      checkable={checkable}
      rowChecks={checkable && !onSelect}
      blockNode={blockNode}
      lines={showLine !== false}
      renderTitle={renderTitle}
      on={latest}
    />
  )

  if (scrolls)
    return (
      <FlatList
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        style={[{ alignSelf: 'stretch' }, style]}
        keyboardShouldPersistTaps="handled"
        data={rows}
        keyExtractor={({ node }) => String(node.key)}
        renderItem={({ item }) => draw(item)}
        // Enough for the first screen of a phone at once.
        initialNumToRender={20}
      />
    )
  return (
    <View testID={testID} accessibilityLabel={accessibilityLabel} style={[{ alignSelf: 'stretch' }, style]}>
      {rows.map(draw)}
    </View>
  )
}
