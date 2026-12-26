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
    silent: { type: boolean, default: false }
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
The blocks are decorative. With `silent` there is no status,
no text and the whole skeleton is `aria-hidden`: for one of many skeletons whose parent announces the loading once.

## Reduced motion

The shimmer is switched off and its gradient removed, so the lines are plain, still blocks.
