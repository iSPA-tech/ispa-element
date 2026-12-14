---
id: skeleton
status: beta
summary: Grey lines that stand in for text while it loads, replaced by the real content when it is ready.
anatomy: [root, avatar, line, label]
api:
  props:
    lines: { type: number, default: 3 }
    avatar: { type: boolean, default: false }
    loading: { type: boolean, default: true }
    paragraph: { type: object }
    title: { type: boolean, default: true }
    rows: { type: number }
    active: { type: boolean, default: true }
  slots: [default]
  events: []
states: [loading, loaded]
keyboard: []
aria:
  role: status
  attributes: [aria-busy]
motion:
  - part: line
    property: [background-position]
    duration: 1.6s
    curve: linear
    reduced: static block, no shimmer
footprint: { width: fluid }
strings:
  ispa.skeleton.loading: Loading
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-skeleton
  props: { loading: loading, avatar: avatar, active: active, paragraph: paragraph, title: title, rows: rows }
  slots: { default: default }
  unsupported: [round, 'a-skeleton-button', 'a-skeleton-input', 'a-skeleton-image']
---

# Skeleton

While `loading` is true it shows `lines` grey lines (the last one shorter), with a round avatar block before them
when `avatar` is set. When `loading` turns false it renders the default slot instead, so one tag wraps both
states:

```html
<i-skeleton :loading="pending" :lines="4">
  <article>…</article>
</i-skeleton>
```

Attributes passed to the component go to the skeleton, not to the slot content.

Use it for content that takes more than a moment and whose shape is known. Match `lines` to the text it stands
for, so the page does not jump when the content arrives. A button that is working shows its own spinner.

## Accessibility

The skeleton is a status region marked `aria-busy`, with the hidden text `ispa.skeleton.loading` ("Loading").
The blocks are decorative.

## Reduced motion

The shimmer is switched off and its gradient removed, so the lines are plain, still blocks.

## Coming from ant-design

`a-skeleton` pages keep their props. `paragraph` is the ant-design object: `{ rows: 4 }` gives four lines plus
the title line, five in all, as ant-design draws it; `title` set to false leaves the title line out. `rows` is a
number of lines without a title line. `active` is accepted and changes nothing: the sweep always runs, except
under reduced motion. `lines` wins when none of the three is given.
