---
id: steps
status: beta
summary: Row of numbered steps that shows how far a person is in a process, with the finished, current and coming steps told apart.
anatomy: [root, step, icon, title, subtitle, description, connector]
api:
  props:
    current: { type: number, default: 0 }
    items: { type: array, default: [] }
    size: { type: string, default: default, values: [default, small] }
    status: { type: string, default: process, values: [wait, process, finish, error] }
  slots: []
  events: []
states: [wait, process, finish, error]
keyboard: []
aria:
  role: list
  attributes: [aria-current, aria-label, aria-labelledby]
motion: []
footprint: { width: fluid, height: '32px for the icons, 24px small' }
strings:
  ispa.steps.finish: Completed
  ispa.steps.error: Error
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-steps
  props: { current: current, items: items, size: size, status: status }
  unsupported: [direction, labelPlacement, type, percent, progressDot, initial, responsive, onChange, v-model:current, iconPrefix]
---

# Steps

The ant-design `a-steps`, horizontal, with the data in `items`: `{ title, subTitle, description, status }`.

- `current` is the zero based step being worked on. Steps before it are finished (a check mark), the current one is
  in `status` (default `process`), the ones after it wait. An item's own `status` overrides this.
- The current step carries `aria-current="step"`. A finished or failed step says so to a screen reader, so the colour
  never stands alone.
- `size="small"` is the 24px icon. ant-design's `small` is the only other size.
- When the steps are narrower than 28rem (a phone, or large text) they stack: each step on its own row with its connector
  running down from the icon.
- Steps are not buttons: `onChange` and clickable steps are not supported.

## Expressive

No expressive effect of its own.
