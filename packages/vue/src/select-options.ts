import { Comment, Fragment, Text, type Slot, type VNode } from 'vue'

/** The value of one option of a select. A select with several values holds an array of it. */
export type SelectValue = string | number | boolean
/** One option as the select works with it, whichever way the page gave it. */
export type SelectEntry = {
  value: SelectValue
  /** Plain text of the option: its label, or the text of its content. */
  label: string
  disabled: boolean
  /** Label of the group the option is in, or ''. */
  group: string
  /** What the page gave: the option object, or the props of the `i-select-option`. Handed to slots, filters and events. */
  raw: Record<string, unknown>
  /** The content of an `i-select-option`, when it has any. */
  slot: Slot | null
  /** Made from typed text in tags mode. */
  created?: boolean
}

/** The second line of an option, or ''. */
export const entryDescription = (entry: SelectEntry): string => (typeof entry.raw.description === 'string' ? entry.raw.description : '')
/** The picture of an option: its URL, '' for initials, or null when the option has no avatar. */
export const entryAvatar = (entry: SelectEntry): string | null => (typeof entry.raw.avatar === 'string' ? entry.raw.avatar : null)
/** An option with a second line or an avatar is drawn as a two-line row. */
export const isRichEntry = (entry: SelectEntry): boolean => entryDescription(entry) !== '' || entryAvatar(entry) !== null
/** Up to two capital letters from the first letters of the first two words. */
export const initialsOf = (label: string): string =>
  label
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]!.toUpperCase())
    .join('')

export type FieldNames = { label?: string; value?: string; options?: string; disabled?: string; groupLabel?: string }

/** Options from the `options` prop. An entry with a nested list is a group. */
export function entriesFromData(options: unknown[], names: FieldNames): SelectEntry[] {
  const key = { label: names.label ?? 'label', value: names.value ?? 'value', options: names.options ?? 'options', disabled: names.disabled ?? 'disabled', groupLabel: names.groupLabel ?? names.label ?? 'label' }
  const out: SelectEntry[] = []
  const add = (item: unknown, group: string) => {
    if (item === null || typeof item !== 'object') {
      out.push({ value: item as SelectValue, label: String(item), disabled: false, group, raw: { value: item, label: String(item) }, slot: null })
      return
    }
    const raw = item as Record<string, unknown>
    const nested = raw[key.options]
    if (Array.isArray(nested)) {
      const label = String(raw[key.groupLabel] ?? '')
      for (const child of nested) add(child, label)
      return
    }
    const value = raw[key.value] as SelectValue
    out.push({ value, label: String(raw[key.label] ?? value ?? ''), disabled: raw[key.disabled] === true, group, raw, slot: null })
  }
  for (const item of options) add(item, '')
  return out
}

const isOn = (value: unknown) => value === true || value === ''

/** The text inside rendered vnodes, in order. */
export function textOf(nodes: unknown): string {
  if (nodes === null || nodes === undefined || typeof nodes === 'boolean') return ''
  if (typeof nodes === 'string' || typeof nodes === 'number') return String(nodes)
  if (Array.isArray(nodes)) return nodes.map(textOf).join('')
  const node = nodes as VNode
  if (node.type === Comment) return ''
  if (node.type === Text) return String(node.children ?? '')
  const children = node.children
  if (children && typeof children === 'object' && !Array.isArray(children)) {
    const slot = (children as Record<string, unknown>).default
    return typeof slot === 'function' ? textOf((slot as Slot)()) : ''
  }
  return textOf(children)
}

/**
 * Options from the default slot: `i-select-option` vnodes, inside `i-select-opt-group` vnodes or not. The vnodes
 * are read, not rendered, so the order on the page is the order in the list and a `v-for` or `v-if` just works.
 */
export function entriesFromSlot(nodes: VNode[], isOption: (type: unknown) => boolean, isGroup: (type: unknown) => boolean, group = '', out: SelectEntry[] = []): SelectEntry[] {
  for (const node of nodes) {
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) entriesFromSlot(node.children as VNode[], isOption, isGroup, group, out)
      continue
    }
    const props = (node.props ?? {}) as Record<string, unknown>
    const slot = node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? ((node.children as Record<string, unknown>).default as Slot | undefined) : undefined
    if (isGroup(node.type)) {
      if (slot) entriesFromSlot(slot(), isOption, isGroup, String(props.label ?? ''), out)
    } else if (isOption(node.type)) {
      const text = slot ? textOf(slot()).trim() : ''
      const label = props.label !== undefined && props.label !== null ? String(props.label) : text || String(props.value ?? '')
      out.push({ value: props.value as SelectValue, label, disabled: isOn(props.disabled), group, raw: { ...props, value: props.value, label, children: text }, slot: slot ?? null })
    }
  }
  return out
}
