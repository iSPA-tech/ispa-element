---
id: drawer
status: beta
summary: Panel that slides in from an edge of the screen over the page, with a title, a body and an optional footer, on a native modal dialog element.
anatomy: [root, wrap, panel, header, close, title, extra, body, footer]
api:
  props:
    modelValue: { type: boolean, default: false }
    title: { type: string, default: '' }
    placement: { type: string, default: right, values: [right, left, top, bottom] }
    width: { type: number | string, default: 378 }
    height: { type: number | string, default: 378 }
    footer: { type: string, default: '' }
    closable: { type: boolean, default: true }
    maskClosable: { type: boolean, default: true }
    destroyOnClose: { type: boolean, default: false }
    keyboard: { type: boolean, default: true }
    bodyStyle: { type: object }
    headerStyle: { type: object }
    maskStyle: { type: object }
    contentWrapperStyle: { type: object }
    rootClassName: { type: string, default: '' }
  slots: [default, title, extra, footer]
  events: [close, afterOpenChange, 'update:modelValue']
states: [closed, open]
keyboard:
  - { keys: [Escape], action: 'emit close and ask to close, unless keyboard is false' }
  - { keys: [Tab, Shift+Tab], action: 'move between the controls of the drawer; the page behind is inert' }
  - { keys: [Enter, Space], action: 'press the focused button, including the close button' }
aria:
  role: dialog
  attributes: [aria-modal, aria-labelledby, aria-label]
motion:
  - part: root
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: '378px wide on the left and right, at most the viewport width', height: 'the full height on the left and right; 378px on the top and bottom' }
strings:
  ispa.drawer.close: Close
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-drawer
  props: { open: modelValue, title: title, placement: placement, width: width, height: height, footer: footer, closable: closable, maskClosable: maskClosable, destroyOnClose: destroyOnClose, keyboard: keyboard, bodyStyle: bodyStyle, headerStyle: headerStyle, maskStyle: maskStyle, contentWrapperStyle: contentWrapperStyle, rootClassName: rootClassName }
  events: { close: close, afterOpenChange: afterOpenChange }
  slots: { default: default, title: title, extra: extra, footer: footer }
  unsupported: [zIndex, getContainer, mask, closeIcon, size, forceRender, push, drawerStyle, footerStyle]
---

# Drawer

A panel that comes in from the right edge by default, for a form or a detail view that should not leave the page.
It is a native `<dialog>` opened with `showModal()`, so it sits in the top layer, the page behind is inert, and
Escape arrives as a `cancel` event that the component controls.

```vue
<i-drawer v-model="open" title="Edit post" :width="480" @close="reset">
  <post-form />
  <template #footer><i-button variant="primary" @click="save">Save</i-button></template>
</i-drawer>
```

The component never closes itself: the close button, a click on the dark area and Escape emit `close` and
`update:modelValue` with `false`; the page sets `modelValue`. This is how ant-design's drawer works.

## Behavior

- Placement `right` (default) and `left` use `width` (378px) and the full height; `top` and `bottom` use `height`
  (378px) and the full width. A number is pixels; a string is any CSS length. Never wider than the viewport.
- The header is 16px and 24px of padding with a bottom border: the close button first, then the title, then the
  `extra` slot at the far end. The body has 24px of padding and scrolls. The footer has 8px and 16px of padding and
  a top border. With `closable` false the close button is not drawn; with no title and no extra the header is not drawn
  unless the close button is.
- The body is rendered the first time the drawer opens and kept afterwards; with `destroyOnClose` it is removed on close.
- `afterOpenChange` is emitted with `true` once it has opened and with `false` once it has closed.
- When it closes, the focus returns to the element that had it before. The page does not scroll behind it; nested
  drawers and modals lock the page once.
- `bodyStyle` is an object of CSS properties set on the body element. `headerStyle`, `maskStyle` (the dark area) and
  `contentWrapperStyle` (the panel) work the same way on their parts, all with `important`; `headerStyle` of
  `{ display: 'none' }` hides the header. `rootClassName` is added to the root `<dialog>`.

## Expressive

Under `data-motion="expressive"` the panel slides in from its edge (`animate-drawer-in`, 280ms, `ease-smooth`; a spring would overshoot past the screen edge) and the dark area fades in over 200ms. There is no exit animation.
