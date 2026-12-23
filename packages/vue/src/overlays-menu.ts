import { Fragment, type InjectionKey, type Ref, type VNode } from 'vue'
import { GLASS } from './expressive-classes'
import { textOf } from './select-options'

/** What a menu item click carries (without `item`; `keyPath` has the one key: there are no sub menus). */
export type MenuClick = { key: string; keyPath: string[]; domEvent: Event }

/** What a menu gives its items. */
export type MenuContext = {
  look: 'dropdown' | 'standalone' | 'inline'
  activeKey: Ref<string | null>
  /** The key of an item without a Vue `key`, from its place in the menu. */
  keyOf: (el: HTMLElement) => string
  isSelected: (key: string) => boolean
  press: (key: string, event: Event, itemClick: (payload: MenuClick) => void) => void
}
export const MENU_KEY: InjectionKey<MenuContext> = Symbol('IMenu')

/** What a dropdown gives the menu in its panel. */
export type DropdownContext = { close: () => void }
export const DROPDOWN_KEY: InjectionKey<DropdownContext> = Symbol('IDropdown')

export type MenuEntry = { key: string; label: string; disabled: boolean }

const isOn = (value: unknown) => value === true || value === ''

/**
 * The items of a menu from the vnodes of its slot: fragments are opened (`v-for`, `v-if`), and an item without a
 * `key` gets `item_<position>`, counted over items and dividers as the Blade menu does. The vnodes are read, not rendered, so the order on the page is the order of the list.
 */
export function readMenuItems(nodes: VNode[], isItem: (type: unknown) => boolean, isDivider: (type: unknown) => boolean = () => false, out: MenuEntry[] = [], at = { position: 0 }): MenuEntry[] {
  for (const node of nodes) {
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) readMenuItems(node.children as VNode[], isItem, isDivider, out, at)
      continue
    }
    if (isDivider(node.type)) at.position++
    if (!isItem(node.type)) continue
    const props = (node.props ?? {}) as Record<string, unknown>
    const slot = node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? ((node.children as Record<string, unknown>).default as (() => unknown) | undefined) : undefined
    out.push({ key: node.key !== null && node.key !== undefined ? String(node.key) : `item_${at.position}`, label: slot ? textOf(slot()).trim() : '', disabled: isOn(props.disabled) })
    at.position++
  }
  return out
}

// Literal class names, so the Tailwind scanner finds them.
export const MENU_ROOT: Record<MenuContext['look'], string> = {
  dropdown: 'm-0 list-none rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border outline-none ' + GLASS,
  standalone: 'm-0 list-none p-0 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  inline: 'm-0 list-none p-0 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
}
const ITEM_BASE = 'relative flex items-center text-sm gap-2 transition-colors duration-fast ease-standard select-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'
const ITEM_SHAPE: Record<MenuContext['look'], string> = {
  dropdown: 'rounded px-3 py-[5px] leading-[22px]',
  standalone: 'rounded px-3 py-[5px] leading-[22px]',
  inline: 'mx-1 my-1 h-10 rounded-lg px-4 leading-10',
}
/** The classes of an item for its state. Disabled wins over everything, then selected, then danger. */
export function menuItemClass(look: MenuContext['look'], state: { disabled: boolean; danger: boolean; selected: boolean }): string {
  const tone = state.disabled
    ? 'cursor-not-allowed text-ink-faint'
    : state.selected
      ? 'cursor-pointer bg-primary-soft text-primary-ink'
      : state.danger
        ? 'cursor-pointer text-danger-ink hover:bg-danger-soft focus:bg-danger-soft'
        : 'cursor-pointer text-ink hover:bg-surface-hover focus:bg-surface-hover'
  return `${ITEM_BASE} ${ITEM_SHAPE[look]} ${tone}`
}
