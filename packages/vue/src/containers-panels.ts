import { Comment, Fragment, Text, type Slot, type VNode } from 'vue'

/** One child element (tab panel, collapse panel, descriptions item) as its parent works with it. */
export type PanelNode = {
  /** The Vue `key` of the child, or its position when it has none. */
  key: string | number
  props: Record<string, unknown>
  /** The named slots of the child; a plain array of children counts as the default slot. */
  slots: Record<string, Slot>
}

/** Nothing on the page: no nodes, or only comments, white space and empty fragments (what a `v-if` leaves). */
export const isEmptyNodes = (nodes: VNode[] | undefined): boolean =>
  !nodes ||
  nodes.every((node) =>
    node.type === Comment ||
    (node.type === Text && String(node.children ?? '').trim() === '') ||
    (node.type === Fragment && isEmptyNodes(node.children as VNode[])),
  )

/** A boolean attribute as a template writes it: `disabled` is `''`, `:disabled="true"` is `true`. */
export const isOn = (value: unknown) => value === true || value === ''

/**
 * The children of a container, read from the vnodes of its default slot instead of rendered. The order on the
 * page is the order in the list, and a `v-for` or `v-if` just works. The `key` stays the one the page wrote, so
 * `<a-tab-pane key="x">` becomes `<i-tab-panel key="x">` without a rename.
 */
export function readPanels(nodes: VNode[] | undefined, isPanel: (type: unknown) => boolean, out: PanelNode[] = []): PanelNode[] {
  for (const node of nodes ?? []) {
    if (node.type === Comment) continue
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) readPanels(node.children as VNode[], isPanel, out)
      continue
    }
    if (!isPanel(node.type)) continue
    const children = node.children
    const slots: Record<string, Slot> = {}
    if (Array.isArray(children)) slots.default = () => children as VNode[]
    else if (children && typeof children === 'object') {
      for (const [name, slot] of Object.entries(children)) if (typeof slot === 'function') slots[name] = slot as Slot
    }
    const key = typeof node.key === 'string' || typeof node.key === 'number' ? node.key : out.length
    out.push({ key, props: (node.props ?? {}) as Record<string, unknown>, slots })
  }
  return out
}
