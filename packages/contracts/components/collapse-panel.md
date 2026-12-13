---
id: collapse-panel
status: beta
summary: One section of a collapse, with a header and content.
anatomy: []
api:
  props:
    header: { type: string, default: '' }
  slots: [default, header, extra]
  events: []
states: []
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fluid }
strings: {}
depends_on: []
gate: []
replaces:
  antd: a-collapse-panel
  props: { header: header }
  slots: { header: header, extra: extra }
  unsupported: [forceRender, showArrow, disabled, collapsible, destroyInactivePanel]
---

# Collapse panel

Data for the `i-collapse` around it: the collapse reads the `key`, `header` and the slots, and draws the section
itself. The element renders nothing on its own.

`header` is the title as text; the `header` slot takes markup. The `extra` slot sits at the end of the header and
shows whether the panel is open or not. A click on it also opens or closes the panel, as in ant-design; keep
buttons out of it, or stop their click.
