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
    property: [background-color]
    duration: base
    curve: standard
    reduced: appears at once
  - part: panel
    property: [translate]
    duration: 280ms
    curve: smooth
    reduced: appears at once
footprint: { width: fixed, min_width: '378px wide on the left and right, at most the viewport width', height: 'the full height on the left and right; 378px on the top and bottom' }
strings:
  ispa.drawer.close: Close
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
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
`update:modelValue` with `false`; the page sets `modelValue`.

## Behavior

- Placement `right` (default) and `left` use `width` (378px) and the full height; `top` and `bottom` use `height`
  (378px) and the full width. A number is pixels; a string is any CSS length. Never wider than the viewport.
- The header is 16px and 24px of padding with a bottom border: the title, then the
  `extra` slot, then the close button at the end. The close button is last in the DOM, so the first focus goes to the
  first control of the drawer. The body has 24px of padding and scrolls. The footer has 8px and 16px of padding and
  a top border. With `closable` false the close button is not drawn; with no title and no extra the header is not drawn
  unless the close button is.
- The body is rendered the first time the drawer opens and kept afterwards; with `destroyOnClose` it is removed on close.
- `afterOpenChange` is emitted with `true` once it has opened and with `false` once it has closed.
- The page decides, not the browser. Escape is used up on key down, also with `keyboard` false: a browser lets a page
  prevent the dialog's `cancel` event only once per user action, and then closes the dialog by itself. When the dialog is
  closed natively all the same (a second back gesture, a form with `method="dialog"`), the component asks to close, and
  shows the dialog again if the page keeps it open. The scroll lock is always released with the last close.
- Escape closes one layer at a time: a panel, a popconfirm or a tooltip inside it closes first.
- When it closes, the focus returns to the control that opened it, and a drawer that lies under another dialog is `inert`,
  both by the rules of the [modal](modal.md). The page does not scroll behind it; nested drawers and modals lock the page
  once.
- `bodyStyle` is an object of CSS properties set on the body element. `headerStyle`, `maskStyle` (the dark area) and
  `contentWrapperStyle` (the panel) work the same way on their parts, all with `important`; `headerStyle` of
  `{ display: 'none' }` hides the header. `rootClassName` is added to the root `<dialog>`.

## Motion

The panel slides in from the edge it is on: from the right edge to the left for `right`, from the left edge to the right for
`left`, and in the same way from the top and the bottom (`animate-drawer-in`, 280ms, `ease-smooth`; a spring would overshoot past
the screen edge). It is solid from the first moment, and only the dark area behind it fades in. This is the same with and without
`data-motion="expressive"`. With reduced motion the drawer is there at once. There is no exit animation.

## Blade: a dialog that is open after a reload

`open` renders the dialog open, for example after a refused form. No press opened it, so there is no control for the focus to go back to. `opener` is the id of
that control: it gets the focus when the dialog closes, also when something else on the page had taken the focus on load. A dialog that a press opens still gives
the focus back to what was pressed; `opener` is only for when nothing was.
