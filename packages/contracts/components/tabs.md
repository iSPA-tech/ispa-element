---
id: tabs
status: beta
summary: Switch between panels of content that share one place on the page, with a bar of tabs on top.
anatomy: [root, tablist, tab, tab-label, ink, autoplay, timer, panels, panel]
api:
  props:
    modelValue: { type: string | number }
    size: { type: string, default: base, values: [xs, base, lg] }
    type: { type: string, default: line, values: [line, card] }
    autoplay: { type: boolean, default: false }
    interval: { type: number, default: 6000 }
  slots: [default]
  events: [update:modelValue, change]
states: [idle, hover, focus-visible, active, disabled]
keyboard:
  - { keys: [ArrowRight, ArrowDown], action: move the focus to the next enabled tab without choosing it, wraps: true }
  - { keys: [ArrowLeft, ArrowUp], action: move the focus to the previous enabled tab without choosing it, wraps: true }
  - { keys: [Home], action: move the focus to the first enabled tab }
  - { keys: [End], action: move the focus to the last enabled tab }
  - { keys: [Enter, Space], action: choose the focused tab }
  - { keys: [Tab], action: 'enter the tab bar on the chosen tab, then move on to the pause button (with autoplay) and the panel' }
  - { keys: [Enter, Space], action: 'on the pause button: pause or resume autoplay' }
aria:
  role: tablist
  item_role: tab
  attributes: [aria-selected, aria-controls, aria-labelledby, aria-disabled, aria-orientation, aria-pressed]
motion:
  - part: tab
    property: [color]
    duration: fast
    curve: standard
    reduced: changes at once
  - part: timer
    property: [scale]
    duration: interval
    curve: linear
    reduced: not shown
footprint: { width: fluid, height: 'bar 12px above and below the label (16px large, 8px xs), 32px between tabs, 1px bar line, 2px ink under the chosen tab, 16px under the bar' }
strings:
  ispa.tabs.pause: Pause
  ispa.tabs.play: Play
depends_on: [tab-panel]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Tabs

Put one `i-tab-panel` in the slot for each tab. The tabs read their panels, so `v-for` and `v-if` work as on any
element. The `key` of a panel is its id: `<i-tab-panel key="profile" tab="Profile">`, A panel without a `key` gets its position as the key.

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
start on the first enabled tab. A key that matches no panel (the panel was removed, or the key came from an old link) shows
the first enabled tab, and nothing is emitted. In Blade with `query`, a key in the address that names a disabled tab is
ignored in the same way.

## Panels

Only the chosen panel is shown. A panel is built the first time it is chosen and then kept, hidden, so a form or a
chart inside it keeps its state when the person goes to another tab.
`destroyInactiveTabPane` had no use in the admin and is not supported.

## Size and type

`size` follows the control scale: the sizes are `xs`, `base` and `lg`. `type="card"` draws the tabs as boxes on a tinted bar. `editable-card` (add and remove
buttons) is not supported.

## Keyboard

The tabs activate on Enter or Space and follow the pattern from the WAI-ARIA authoring guide: the bar is
one tab stop (on the chosen tab), arrow keys move the focus and wrap, and Home and End go to the ends. Arrow keys
move the focus only; Enter or Space chooses (manual activation), so moving along the bar does not load every panel
on the way. Disabled tabs are skipped. The tab bar scrolls sideways inside itself when the tabs do not fit; there is
no overflow menu.

## Naming

Give the bar a name with `aria-label` or `aria-labelledby` on the root when more than one set of tabs is on a page.

## Autoplay

Inspired by Lucian UX/UI Prompt #213 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#213

With `autoplay` the tabs choose the next enabled tab by themselves every `interval` milliseconds (default `6000`),
and wrap from the last tab to the first. A pause button sits at the end of the tab bar, and a thin bar under the chosen
tab fills while the tab waits for its turn. The button reads "Pause" while the tabs run and "Play" while they do not, and
carries `aria-pressed`. The bar is a timer, so it is the one motion here that lasts longer than 300ms.

Autoplay stops for good on the first click or key press on the tab bar; the person is then in charge, and only the
button starts it again. It waits while the pointer is over the panel or the focus is inside it, and while the page is in
the background, and starts counting again from a full `interval` afterwards. It never starts under reduced motion:
there the button and the bar are not shown. When reduced motion is turned on after the page loaded, the chosen tab
stays until the setting is turned off. Without `autoplay` the tabs render exactly as before.

## Showing a field

A bubbling `ispa:reveal` event from inside an inactive panel chooses that tab (a disabled tab is not chosen) and, under autoplay, stops it for good. The form's error summary raises it, so a link reaches a field in a tab that is not shown.

## Expressive

Under `data-motion="expressive"` (line type only) a line indicator slides under the chosen tab (`translate-x-(--x)`, `duration-base`) and replaces the tab's own underline. The line has the tab's real width (`w-(--w)`) and rests at scale 1, so it matches the tab at a fractional display scale (125%, 150%). The indicator is rendered only while the switch is on and the OS does not ask for reduced motion. Blade renders the indicator hidden in the bar (so the page is unchanged without the switch or without JavaScript); `ispaTabs` shows it under the same conditions and sets `data-sliding` on the bar, which drops the tabs' own underline.
