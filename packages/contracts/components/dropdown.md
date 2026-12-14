---
id: dropdown
status: beta
summary: Menu or other panel that opens beside an element on hover, click or right click.
anatomy: [trigger, panel]
api:
  props:
    modelValue: { type: boolean }
    trigger: { type: string | array, default: [hover], values: [hover, click, contextmenu] }
    placement: { type: string, default: bottomLeft, values: [top, topLeft, topRight, bottom, bottomLeft, bottomRight, left, leftTop, leftBottom, right, rightTop, rightBottom] }
    disabled: { type: boolean, default: false }
  slots: [default, overlay]
  events: ['update:modelValue', openChange]
states: [closed, open, disabled]
keyboard:
  - { keys: [Enter, Space, ArrowDown], action: 'on the trigger, open the panel and move the focus to the first enabled menu item' }
  - { keys: [ArrowDown], action: 'on the trigger while it is open, move the focus into the menu' }
  - { keys: [Escape], action: close the panel and return the focus to the trigger }
  - { keys: [Tab], action: close the panel and move on }
aria:
  attributes: [aria-haspopup, aria-expanded]
motion:
  - part: panel
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: 'the trigger, at most as wide as its content needs' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-dropdown
  props: { open: modelValue, trigger: trigger, placement: placement, disabled: disabled }
  events: { openChange: openChange }
  slots: { overlay: overlay }
  unsupported: [overlayClassName, overlayStyle, getPopupContainer, arrow, destroyPopupOnHide, mouseEnterDelay, mouseLeaveDelay, align]
---

# Dropdown

Wrap the element that opens the panel. The `overlay` slot holds an `i-menu`; the menu gets the dropdown look
(padding 4px, radius 8px, shadow, items 5px 12px with a line height of 22px).

```vue
<i-dropdown :trigger="['click']" placement="bottomRight">
  <i-button>Actions</i-button>
  <template #overlay>
    <i-menu @click="({ key }) => run(key)">
      <i-menu-item key="edit">Edit</i-menu-item>
      <i-menu-divider />
      <i-menu-item key="remove" danger>Delete</i-menu-item>
    </i-menu>
  </template>
</i-dropdown>
```

`trigger` takes one name or an array of names. `v-model` (`v-model:open` in ant-design) holds the open state; it
is controlled when bound. A dropdown adds no element around its trigger.

## Behavior

- Hover opens after 0.15 s and closes 0.1 s after the pointer leaves the trigger and the panel. The pointer may
  rest on the panel.
- Click toggles. A right click (`contextmenu`) opens the panel at the pointer.
- A click outside, Escape and Tab close it. A click on a menu item closes it, even when the page's own click
  handler throws.
- A mouse click opens the menu and keeps the focus on the trigger. Opening with the keyboard moves the focus to
  the first enabled item.
- Inside an open dialog the panel is placed inside that dialog, so it is not hidden behind it.
- There is no arrow, as on the tooltip and the popconfirm.

## Expressive

Under `data-motion="expressive"` the dropdown fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`, so a panel that flipped above its anchor grows from the bottom. Under `data-look="expressive"` its menu is a frosted surface (`bg-glass`, `backdrop-blur-sm`, `inset-ring-glass-line`, `shadow-lift`). It has no exit animation: closing removes it at once, so no half-faded panel is left behind.
