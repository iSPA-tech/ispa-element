---
id: menu-item
status: beta
summary: One entry of a menu.
anatomy: [root, icon, label]
api:
  props:
    danger: { type: boolean, default: false }
    disabled: { type: boolean, default: false }
  slots: [default, icon]
  events: [click]
states: [hover, active, selected, disabled, danger]
keyboard:
  - { keys: [Enter, Space], action: 'activate the item (the menu handles the other keys)' }
aria:
  role: menuitem
  attributes: [aria-disabled]
motion: []
footprint: { width: fluid, height: '32px: 5px 12px padding and a line height of 22px' }
strings: {}
depends_on: []
gate: []
replaces:
  antd: a-menu-item
  props: { danger: danger, disabled: disabled }
  events: { click: click }
  slots: { icon: icon }
  unsupported: [title, itemIcon]
---

# Menu item

Set the item key with `key`. `click` gives `{ key, keyPath, domEvent }`; the item's own listener runs before the
menu's. A disabled item gives no click and does not close a dropdown.
