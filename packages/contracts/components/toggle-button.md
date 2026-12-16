---
id: toggle-button
status: beta
summary: A button that stays pressed or not, such as a like or a save, with an icon that fills when pressed, an optional count and a loading state for a save in flight.
anatomy: [root, icon, label, count, burst]
api:
  props:
    pressed: { type: boolean, default: false }
    label: { type: string, default: '' }
    icon: { type: string, default: heart, values: [heart, bookmark, star] }
    count: { type: number, default: null }
    loading: { type: boolean, default: false }
    size: { type: string, default: sm, values: [xs, sm, base, md, lg] }
  slots: []
  events: [update:pressed, change]
states: [off, pressed, hover, focus-visible, active, loading]
keyboard:
  - { keys: [Enter, Space], action: toggle }
aria:
  attributes: [aria-pressed, aria-busy]
motion:
  - { part: icon, property: [scale], duration: 300ms, curve: --ease-spring, reduced: no scale }
  - { part: burst, property: [translate, opacity], duration: 400ms, curve: ease-out, reduced: no burst }
footprint: { width: fluid, min_width: 'the label, the icon and a count of at least three digits', height: 'the height of the chosen button size' }
strings: {}
depends_on: [button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Toggle button

Inspired by Lucian UX/UI Prompt #022 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#022

For a like, a save or a favourite: one press switches it on, the next press switches it off.

- `label` is the name of the button and never changes ("Thích", "Lưu bài"). The state is carried by `aria-pressed`, not
  by a new name, so a screen reader says "Thích, toggle button, pressed".
- `icon` is `heart` (default), `bookmark` or `star`. Off, it is an outline; pressed, it is filled and takes the colour
  of the action (red for the heart, the brand colour for the others).
- `count` is shown after the label with `tabular-nums` and room for three digits, so the width does not jump when it
  changes from 99 to 100. The page owns the count: change it in the same step as `pressed`. With `null` there is no count.
- A press flips the state at once. Vue emits `update:pressed` (use `v-model:pressed`) and `change` with the new value;
  Blade raises `ispa-toggle-button-change` with `detail: { pressed }`. The page owns the save and any revert: when the
  server refuses, set `pressed` and `count` back.
- While `loading` is on, presses are ignored and the button has `aria-busy="true"`. It keeps the focus, because it is
  not disabled.
- Blade: the page can set the state of a button with the event `ispa-toggle-button-set` on it, with
  `detail: { pressed?, count?, loading? }`.

## Expressive

Under `data-motion="expressive"` pressing the button scales the icon from 1 to 1.25 and back over 300ms and sends six
small dots outward from it over 400ms. Unpressing has no burst, and neither has reduced motion.
