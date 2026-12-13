---
id: tab-panel
status: beta
summary: One tab of a tabs element, with its label and its content.
anatomy: []
api:
  props:
    tab: { type: string, default: '' }
    disabled: { type: boolean, default: false }
  slots: [default, tab]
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
  antd: a-tab-pane
  props: { tab: tab, disabled: disabled }
  slots: { tab: tab }
  unsupported: [forceRender, closable, name]
---

# Tab panel

Data for the `i-tabs` around it: the tabs read the `key`, `tab`, `disabled` and the content, and draw the tab and
the panel themselves. The element renders nothing on its own.

`tab` is the label as text. Use the `tab` slot for a label with an icon or a badge.
