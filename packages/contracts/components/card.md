---
id: card
status: beta
summary: Bordered box that groups related content under an optional title bar.
anatomy: [root, head, title, extra, body, spotlight, spotlight-glow, spotlight-ring]
api:
  props:
    title: { type: string, default: '' }
    extra: { type: string, default: '' }
    size: { type: string, default: default, values: [default, small] }
    bordered: { type: boolean, default: true }
    loading: { type: boolean, default: false }
    spotlight: { type: boolean, default: false }
  slots: [default, title, extra]
  events: []
states: [idle, loading]
keyboard: []
aria:
  attributes: [aria-busy]
motion:
  - { part: spotlight, property: [opacity], duration: 200ms, curve: ease, reduced: not shown }
footprint: { width: fluid, height: 'bar at least 56px (38px small), padding 0 24px (0 12px small), title 16px semibold (14px small); body padding 24px (12px small); 8px radius, 1px border' }
strings: {}
depends_on: [skeleton]
gate: [light, dark, 375px, axe, no-console-errors]
replaces:
  antd: a-card
  props: { title: title, extra: extra, size: size, bordered: bordered, loading: loading }
  slots: { title: title, extra: extra }
  unsupported: [bodyStyle, headStyle, hoverable, cover, actions, tabList, activeTabKey, type]
---

# Card

```vue
<i-card title="Delivery" size="small">
  <template #extra><a href="#">Edit</a></template>
  ...
</i-card>
```

## Title bar

The bar shows when the card has a `title`, an `extra`, or either slot. The title takes the space that is left and
is cut with an ellipsis; `extra` sits at the end in normal weight. Without any of them the card has only a body.
The title is plain text and not a heading, because only the page knows the right level: put an `h2` or `h3` in the
`title` slot when the card is a section of the page.

## Size

`default` and `small` are the two sizes. They set the bar height, the paddings and the title size listed
in the footprint.

## Loading

With `loading` the body shows four skeleton lines and the card is marked `aria-busy`. The content is not rendered
until loading ends. `bodyStyle` is not supported: give the content its own class.

## Spotlight

With `spotlight` a soft light follows the mouse over the card: a blurred circle of the brand colour behind the content,
and a thin highlight on the inside of the edge that is brightest near the pointer. It fades in while the pointer is over
the card. A card with a spotlight clips what it draws to its rounded edge.

The spotlight shows only under `data-motion="expressive"`, on a device with a mouse or trackpad (`hover: hover` and
`pointer: fine`), and never under reduced motion. On a touch screen, and without the motion switch, the card looks
exactly as it does without the option. The pointer position is kept in `--x` and `--y` on the card.

## Expressive

Under `data-motion="expressive"` the card lifts 2px on hover (`translate`, 100ms). Under `data-look="expressive"` it takes a soft shadow and a 12px radius (`--radius-card-x`). Neither applies without its switch.
