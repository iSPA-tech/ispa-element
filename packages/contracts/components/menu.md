---
id: menu
status: beta
summary: List of actions or choices, with the keyboard behavior of a menu. Inside a dropdown it gets the dropdown look.
anatomy: [root, item, divider]
api:
  props:
    selectedKeys: { type: array, default: [] }
    selectable: { type: boolean, default: true }
    mode: { type: string, default: vertical, values: [vertical, inline] }
  slots: [default]
  events: [click, select, 'update:selectedKeys']
states: [item-hover, item-active, item-selected, item-disabled, item-danger]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: 'move to the next or previous enabled item', wraps: true }
  - { keys: [Home, End], action: 'move to the first or last enabled item' }
  - { keys: [Enter, Space], action: 'activate the focused item' }
  - { keys: [a letter], action: 'jump to the item whose text starts with the typed letters' }
aria:
  role: menu
  item_role: menuitem
  attributes: [aria-orientation, aria-disabled]
motion: []
footprint: { width: fluid, min_width: 'the trigger of the dropdown it is in' }
strings: {}
depends_on: [menu-item, menu-divider]
gate: [light, dark, 375px, keyboard, axe, no-console-errors]
replaces:
  antd: a-menu
  props: { selectedKeys: selectedKeys, selectable: selectable, mode: mode }
  events: { click: click }
  unsupported: [openKeys, theme, inlineCollapsed, items, multiple, forceSubMenuRender, style, defaultSelectedKeys, defaultOpenKeys]
---

# Menu

Put `i-menu-item` and `i-menu-divider` elements in the slot. The menu reads them in order, so `v-for` and `v-if`
work. The item key is the Vue `key` of the element.

`click` gives `{ key, keyPath, domEvent }` as ant-design does (`keyPath` is `[key]`; there are no sub menus, and
no `item`). `select` and `update:selectedKeys` fire when `selectable` is on and an item is chosen.

There is no `items` array prop and no `openKeys`: no page used them. `mode="inline"` is the static list with
40px items; `horizontal` and sub menus are not supported.

## Behavior

- Inside an `i-dropdown` the menu is not selectable unless `selectable` is set, as in ant-design.
- The focus moves from item to item (roving focus). A disabled item is skipped and gives no click.
- Look inside a dropdown: container padding 4px, radius 8px, shadow; item padding 5px 12px, line height 22px,
  radius 4px; danger items in the danger color; hover tint.

## Expressive

Under `data-look="expressive"` a menu inside a dropdown is a frosted surface (see dropdown). A standalone or inline menu is unchanged.
