---
id: collapse
status: beta
summary: Stack of panels whose headers open and close their content.
anatomy: [root, panel, header, arrow, header-text, extra, content]
api:
  props:
    modelValue: { type: string | number | array }
    accordion: { type: boolean, default: false }
    bordered: { type: boolean, default: true }
    ghost: { type: boolean, default: false }
    size: { type: string, default: base, values: [xs, base, lg] }
  slots: [default]
  events: [update:modelValue, change]
states: [collapsed, expanded, hover, focus-visible]
keyboard:
  - { keys: [Enter, Space], action: open or close the panel of the focused header }
  - { keys: [Tab], action: 'move between the headers, and into any content that is open' }
aria:
  role: button
  item_role: region
  attributes: [aria-expanded, aria-controls, aria-labelledby]
motion:
  - part: arrow
    property: [transform]
    duration: fast
    curve: standard
    reduced: turns at once
footprint: { width: fluid, height: 'header padding 12px 16px (8px 12px xs, 16px 24px lg); content padding 16px (12px xs, 24px lg); 8px radius; arrow 12px, turns 90 degrees' }
strings: {}
depends_on: [collapse-panel]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-collapse
  props: { activeKey: modelValue, accordion: accordion, bordered: bordered, ghost: ghost, size: size }
  events: { change: change }
  values: { size: { '*': base } }
  unsupported: [defaultActiveKey, items, expandIcon, expandIconPosition, destroyInactivePanel, collapsible]
---

# Collapse

Put one `i-collapse-panel` in the slot for each section. The `key` of a panel is its id, as on
`a-collapse-panel`.

```vue
<i-collapse v-model="open" accordion>
  <i-collapse-panel key="a" header="Shipping">...</i-collapse-panel>
  <i-collapse-panel key="b" header="Billing">...</i-collapse-panel>
</i-collapse>
```

## Value

`v-model` holds the keys of the open panels as an array. A string or a number is read as one open panel. Keys are
compared as text, and the emitted keys are text, as in ant-design.

With `accordion`, one panel is open at most. The value is then one key, or `undefined` when all are closed, and
opening a panel closes the one that was open. Choosing the open panel closes it.

Without `v-model` the collapse keeps its own state and starts closed. `update:modelValue` and `change` carry the
new value. Content is built the first time its panel opens and is then kept, hidden, so a form inside keeps its
state.

## Looks

`bordered` (the default) draws one outlined box with tinted headers; without it the box has no outline and a
line between the panels. `ghost` removes the box, the tint and the lines.

## Size

ant-design-vue 4.2.6 reads a `size` attribute but draws nothing for it, so a page that wrote `size="small"` looks
the default today. The codemod therefore writes `base` for every value, and the page does not move. `xs` and `lg`
exist for new pages.

## Keyboard

The header is a button: Enter and Space open and close, and Tab visits every header. There are no arrow keys,
as in ant-design.

## Expressive

Under `data-motion="expressive"` the arrow turns with a spring (240ms) and a panel fades in when it opens (160ms). The content height does not animate: only opacity does.
