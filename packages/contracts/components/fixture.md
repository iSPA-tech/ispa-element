---
id: fixture
status: beta
summary: Gate fixture, a button that toggles a fading box. Used only by the quality gate's own test; removed in phase 1 Task 1.
anatomy: [button, box]
api:
  props: {}
  slots: []
  events: []
states: [idle, hover, focus-visible, pressed]
keyboard:
  - { keys: [Enter, Space], action: toggle the box }
aria:
  role: button
  attributes: [aria-pressed]
motion:
  - part: box
    property: [opacity]
    duration: base
    curve: standard
    reduced: ends in its final state at once
footprint: { width: fluid }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Fixture

Only the gate's own test uses this contract.
