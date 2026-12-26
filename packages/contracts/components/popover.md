---
id: popover
status: beta
summary: Panel with a title and content that opens beside an element on hover, click or focus.
anatomy: [trigger, root, title, content]
api:
  props:
    modelValue: { type: boolean }
    title: { type: string, default: '' }
    placement: { type: string, default: top, values: [top, topLeft, topRight, bottom, bottomLeft, bottomRight, left, leftTop, leftBottom, right, rightTop, rightBottom] }
    trigger: { type: string | array, default: click, values: [hover, click, focus] }
    overlayClassName: { type: string, default: '' }
    overlayStyle: { type: object }
    overlayInnerStyle: { type: object }
  slots: [default, title, content]
  events: ['update:modelValue', openChange]
states: [closed, open]
keyboard:
  - { keys: [Escape], action: 'close the panel and return the focus to the trigger, unless the focus is in another field' }
  - { keys: [Tab], action: 'with trigger focus, focusing the trigger opens the panel and moving away closes it; with trigger click, Tab past either end of the panel closes it and goes back to the trigger' }
aria:
  role: dialog
  attributes: [aria-labelledby, aria-expanded]
motion:
  - part: root
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: '177px when it has a title; padding 12px, radius 8px' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Popover

Wrap one element. `title` (or the `title` slot) is the heading; the `content` slot is the body.

```vue
<i-popover v-model="open" trigger="click" placement="bottomRight" title="Columns">
  <i-button>Columns</i-button>
  <template #content>...</template>
</i-popover>
```

The padding is 12px, the radius 8px, the title 14px semibold with 8px under it, and the panel has no arrow.
`v-model` (`v-model:open`) holds the open state.

## Behavior

- `click` is the default: it toggles and closes on a click outside or Escape, and the focus moves to the first control of
  the panel. `hover` opens 0.15 s after the pointer enters and closes 0.1 s after it leaves; the pointer may
  rest on the panel. `focus` opens on focus.
- `overlayClassName` is added to the panel. `overlayStyle` and `overlayInnerStyle` are objects of CSS properties set on
  the panel with `important`; the outer and inner layers are one panel, and the inner style wins.
  `zIndex` is not supported: the panel lives in the top layer or in the dialog.
- With `focus`, moving the focus from the panel to something else closes it, as leaving the trigger does.
- Escape returns the focus to the trigger only when the focus was on the trigger, in the panel or nowhere: a panel opened by
  the pointer does not take the focus from the field the person is typing in. The same holds for a dropdown.
- Inside an open dialog the panel is placed inside that dialog.

## Expressive

Under `data-motion="expressive"` the panel fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`, so a panel that flipped above its anchor grows from the bottom. Under `data-look="expressive"` it is a frosted surface (`bg-glass`, `backdrop-blur-md`, `inset-ring-glass-line`, `shadow-lift`). It has no exit animation: closing removes it at once, so no half-faded panel is left behind.
