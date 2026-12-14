---
id: modal
status: beta
summary: Dialog over the page with a title, a body and OK and Cancel buttons, on a native modal dialog element.
anatomy: [root, wrap, panel, header, title, body, footer, cancel, ok, close]
api:
  props:
    modelValue: { type: boolean, default: false }
    title: { type: string, default: '' }
    width: { type: number | string, default: 520 }
    footer: { type: string | boolean | null }
    okText: { type: string, default: '' }
    cancelText: { type: string, default: '' }
    okType: { type: string, default: primary, values: [primary, danger, default] }
    okButtonProps: { type: object }
    confirmLoading: { type: boolean, default: false }
    maskClosable: { type: boolean, default: true }
    destroyOnClose: { type: boolean, default: false }
    centered: { type: boolean, default: false }
    fullscreen: { type: boolean, default: false }
    closable: { type: boolean, default: true }
    keyboard: { type: boolean, default: true }
    wrapClassName: { type: string, default: '' }
    bodyStyle: { type: object }
  slots: [default, title, footer]
  events: [ok, cancel, afterClose, 'update:modelValue']
states: [closed, open, loading]
keyboard:
  - { keys: [Escape], action: 'emit cancel and ask to close, unless keyboard is false' }
  - { keys: [Tab, Shift+Tab], action: 'move between the controls of the dialog; the page behind is inert' }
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
footprint: { width: fixed, min_width: '520px by default, at most the viewport width minus 32px', height: 'the content; 100px from the top, or centered' }
strings:
  ispa.modal.ok: OK
  ispa.modal.cancel: Cancel
  ispa.modal.close: Close
depends_on: [button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-modal
  props: { open: modelValue, title: title, width: width, footer: footer, okText: okText, cancelText: cancelText, okType: okType, okButtonProps: okButtonProps, confirmLoading: confirmLoading, maskClosable: maskClosable, destroyOnClose: destroyOnClose, centered: centered, closable: closable, keyboard: keyboard, wrapClassName: wrapClassName, bodyStyle: bodyStyle, fullscreen: fullscreen }
  events: { ok: ok, cancel: cancel, afterClose: afterClose }
  slots: { default: default, title: title, footer: footer }
  # ant-design 4.2.6 never fires close on a-modal: the page's @close is dead code there, so it is reported, not moved.
  unsupported: [close, onCancel, cancelButtonProps, zIndex, getContainer, closeIcon, mask, maskStyle, forceRender, focusTriggerAfterClose]
  values:
    # An okType ant-design does not know renders as its default button there, so it does here ('*').
    okType: { primary: primary, danger: danger, default: default, '*': default }
---

# Modal

A dialog that sits over the page and blocks it until the person answers. It is a native `<dialog>` opened with
`showModal()`: it lives in the browser's top layer, so no z-index decides what is on top, the page behind is inert, and
Escape arrives as a `cancel` event that the component controls.

```vue
<i-modal v-model="open" title="Rename the tag" :confirm-loading="saving" @ok="save" @cancel="reset">
  <i-input v-model="name" />
</i-modal>
```

The component never closes itself: OK, Cancel, the close button, a click on the dark area and Escape emit `ok` or
`cancel` (and `update:modelValue` with `false` for the four ways to cancel); the page sets `modelValue`. This is how
ant-design's modal works.

## Behavior

- The body is rendered the first time the modal opens and kept afterwards. With `destroyOnClose` it is removed on close.
- Escape and a click on the dark area cancel, unless `keyboard` or `maskClosable` is false. A press that starts inside
  the dialog and ends on the dark area (a drag over text) does not cancel.
- When it opens the browser moves the focus to the first control inside; when it closes the focus returns to the
  element that had it before.
- The page does not scroll behind the dialog. Nested modals lock the page once and release it when the last one closes.
- `afterClose` is emitted once the dialog has closed.
- `footer`: omitted, the footer is Cancel (default button) and OK (primary, spinning while `confirmLoading`), 8px apart,
  right aligned. `null` or `false` hides it; the `footer` slot replaces it.
- `okType="danger"` is ant-design's red default button; for a filled red OK use `:ok-button-props="{ danger: true }"`.
- `width` is a number in pixels or any CSS length, `100%` included. It never exceeds the viewport width minus 32px.
- `wrapClassName` is added to the root `<dialog>`; `class` and `style` on the component go to the panel.
- `fullscreen` makes the panel fill the viewport: no width, top offset, margin or radius, a flex column whose body takes
  the remaining height and scrolls, with the header and the footer in place.
- `bodyStyle` is an object of CSS properties set on the body element.

## Expressive

Under `data-motion="expressive"` the panel pops in (`animate-pop-in`, 220ms, spring) and the dark area fades in over 200ms. Under `data-look="expressive"` nothing changes. There is no exit animation.
