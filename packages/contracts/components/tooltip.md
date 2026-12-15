---
id: tooltip
status: beta
summary: Short hint that appears beside an element on hover and on keyboard focus.
anatomy: [trigger, root]
api:
  props:
    title: { type: string, default: '' }
    placement: { type: string, default: top, values: [top, topLeft, topRight, bottom, bottomLeft, bottomRight, left, leftTop, leftBottom, right, rightTop, rightBottom] }
    open: { type: boolean }
    mouseEnterDelay: { type: number, default: 0.1 }
  slots: [default, title]
  events: ['update:open', openChange]
states: [closed, open]
keyboard:
  - { keys: [Tab], action: 'focus the trigger, which opens the tooltip' }
  - { keys: [Escape], action: close the tooltip }
aria:
  role: tooltip
  attributes: [aria-describedby]
motion:
  - part: root
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: 'the text, at most 320px' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-tooltip
  props: { title: title, placement: placement, open: open, mouseEnterDelay: mouseEnterDelay }
  events: { openChange: openChange }
  slots: { title: title }
  unsupported: [content, effect, trigger, overlayClassName, overlayStyle, color, arrow]
---

# Tooltip

Wrap one element. The tooltip adds no element of its own around it, so the layout does not change.

```vue
<i-tooltip title="Copy the link">
  <i-button aria-label="Copy the link"><template #icon><i-icon icon="content-copy" /></template></i-button>
</i-tooltip>
```

`title` is the text; the `title` slot takes markup. With neither, nothing opens. `placement` uses the
usual side names; the tooltip flips to the other side when it does not fit and stays inside the viewport.
`mouseEnterDelay` is in seconds. `open` (`v-model:open`) controls it from outside.

## Behavior

- Opens after the delay when the pointer enters the trigger, and at once on keyboard focus.
- Stays open while the pointer is on the tooltip itself, so its text can be selected.
- Closes when the pointer leaves, on blur, and on Escape.
- A tooltip is a hint, not a name: an icon-only button still needs `aria-label`.

## Disabled trigger

A disabled button gets no pointer or focus events. When the wrapped element is disabled (or a loading button),
the tooltip puts it in a focusable `span`, so the reason it is disabled can be read on hover and with the
keyboard.

## Accessibility

While open, the trigger points to the tooltip with `aria-describedby`.

## Expressive

Under `data-motion="expressive"` the tooltip fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`. It keeps its inverse surface: no glass. It has no exit animation.
