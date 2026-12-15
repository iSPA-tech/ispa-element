---
id: tabs
status: beta
summary: Switch between panels of content that share one place on the page, with a bar of tabs on top.
anatomy: [root, tablist, tab, tab-label, ink, panels, panel]
api:
  props:
    modelValue: { type: string | number }
    size: { type: string, default: base, values: [xs, base, lg] }
    type: { type: string, default: line, values: [line, card] }
  slots: [default]
  events: [update:modelValue, change]
states: [idle, hover, focus-visible, active, disabled]
keyboard:
  - { keys: [ArrowRight, ArrowDown], action: move the focus to the next enabled tab without choosing it, wraps: true }
  - { keys: [ArrowLeft, ArrowUp], action: move the focus to the previous enabled tab without choosing it, wraps: true }
  - { keys: [Home], action: move the focus to the first enabled tab }
  - { keys: [End], action: move the focus to the last enabled tab }
  - { keys: [Enter, Space], action: choose the focused tab }
  - { keys: [Tab], action: 'enter the tab bar on the chosen tab, then move on to the panel' }
aria:
  role: tablist
  item_role: tab
  attributes: [aria-selected, aria-controls, aria-labelledby, aria-disabled, aria-orientation]
motion:
  - part: tab
    property: [color]
    duration: fast
    curve: standard
    reduced: changes at once
footprint: { width: fluid, height: 'bar 12px above and below the label (16px large, 8px xs), 32px between tabs, 1px bar line, 2px ink under the chosen tab, 16px under the bar' }
strings: {}
depends_on: [tab-panel]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-tabs
  props: { activeKey: modelValue, size: size, type: type }
  events: { change: change }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [defaultActiveKey, tabBarGutter, tabBarExtraContent, tabBarStyle, tabPosition, destroyInactiveTabPane, animated, centered, hideAdd, onEdit, tabChange]
---

# Tabs

Put one `i-tab-panel` in the slot for each tab. The tabs read their panels, so `v-for` and `v-if` work as on any
element. The `key` of a panel is its id: `<i-tab-panel key="profile" tab="Profile">`, as on `a-tab-pane`, so the
codemod does not rename it. A panel without a `key` gets its position as the key.

```vue
<i-tabs v-model="tab" @change="load">
  <i-tab-panel key="profile" tab="Profile">...</i-tab-panel>
  <i-tab-panel key="billing" tab="Billing" disabled>...</i-tab-panel>
</i-tabs>
```

## Value

`v-model` holds the `key` of the chosen panel, in the type the page gave the key. Choosing a tab emits
`update:modelValue`, then `change`, both with the key. Choosing the tab that is already chosen emits nothing.
Keys are compared as text, so key `1` and model `'1'` match. Without `v-model` the tabs keep their own choice and
start on the first enabled tab.

## Panels

Only the chosen panel is shown. A panel is built the first time it is chosen and then kept, hidden, so a form or a
chart inside it keeps its state when the person goes to another tab. This is what ant-design does by default.
`destroyInactiveTabPane` had no use in the admin and is not supported.

## Size and type

`size` follows the control scale: ant-design's `small`, `middle` and `large` are `xs`, `base` and `lg`; the
codemod writes them. `type="card"` draws the tabs as boxes on a tinted bar. `editable-card` (add and remove
buttons) is not supported.

## Keyboard

ant-design 4.2.6 puts every tab in the tab order and activates a tab on Enter or Space; its arrow keys only work in
the overflow menu. These tabs keep Enter and Space and add the pattern from the WAI-ARIA authoring guide: the bar is
one tab stop (on the chosen tab), arrow keys move the focus and wrap, and Home and End go to the ends. Arrow keys
move the focus only; Enter or Space chooses (manual activation), so moving along the bar does not load every panel
on the way. Disabled tabs are skipped. The tab bar scrolls sideways inside itself when the tabs do not fit; there is
no overflow menu.

## Naming

Give the bar a name with `aria-label` or `aria-labelledby` on the root when more than one set of tabs is on a page.

## Expressive

Under `data-motion="expressive"` (line type only) a line indicator slides under the chosen tab (`translate-x-(--x)`, `duration-base`) and replaces the tab's own underline. The indicator is rendered only while the switch is on and the OS does not ask for reduced motion. Blade renders the indicator hidden in the bar (so the page is unchanged without the switch or without JavaScript); `ispaTabs` shows it under the same conditions and sets `data-sliding` on the bar, which drops the tabs' own underline.
