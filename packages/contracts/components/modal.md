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
  - { keys: [Escape], action: 'emit cancel and ask to close, unless keyboard is false or confirmLoading is true' }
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
the modal works.

## Behavior

- The body is rendered the first time the modal opens and kept afterwards. With `destroyOnClose` (Vue, React) it is removed once the dialog has closed, so a form in it starts anew.
- While `confirmLoading` is true the outcome is not known: close requests are ignored and Cancel and the close button
  are disabled. The page can still close the dialog itself.
- React and Svelte: `onOk` / `onok` may return a promise, and the same holds until it settles (in Svelte also while
  `confirmLoading` is true). After it settles, fulfilled or rejected, the person can close the dialog again. In Svelte
  the dialog closes when the promise fulfils, unless it gives `false`; in React closing is the page's work.
- Blade: a listener of `ispa-ok` can call `event.detail.wait(promise)`, and the same holds until the promise settles; OK
  raises no second `ispa-ok`. When it fulfils the dialog closes, or the form of `okForm` is sent; when it rejects the
  dialog stays open, nothing is sent, and OK can be pressed again. A dialog that the page closed meanwhile is left alone,
  also when it was opened again. Without `wait` the dialog closes at once, and a submit OK sends its form at once.
- HTML and Astro have no waiting state: OK closes the dialog at once.
- Recovery: the modal keeps no state about the request. When it fails, the page sets `confirmLoading` to false and shows
  its own error; the dialog is still open, and OK, Cancel, the close button, Escape and the mask work again at once.
- Escape and a click on the dark area cancel, unless `keyboard` or `maskClosable` is false. A press that starts inside
  the dialog and ends on the dark area (a drag over text) does not cancel.
- The page decides, not the browser. Escape is used up on key down, also with `keyboard` false: a browser lets a page
  prevent the dialog's `cancel` event only once per user action, and then closes the dialog by itself. When the dialog is
  closed natively all the same (a second back gesture, a form with `method="dialog"`), the component asks to close, and
  shows the dialog again if the page keeps it open. The scroll lock is always released with the last close.
- Escape closes one layer at a time: a panel, a popconfirm or a tooltip inside it closes first.
- When it opens the browser moves the focus to the first control inside. Blade: a dialog that the server sends open again
  with refused fields begins at the first of them (`aria-invalid`), unless something in it has `autofocus`.
- When it closes the focus returns to the control that opened it, also when that was pressed with the mouse in a browser that gives a pressed button no focus
  (Safari). That control is what had the focus as the dialog opened; when nothing had it, or only something around the
  button, it is the button that was pressed last. When the page opens the dialog by itself and nothing was pressed, the
  focus goes nowhere in particular. A button that gets the focus back after a press with a pointer shows no focus ring;
  after a key it shows what the browser shows.
- When the control that opened it is not there or cannot take the focus:
  - it was in a menu or panel that has closed: the button of that menu or panel gets the focus;
  - it was in a dialog that has closed too: the control that opened that dialog, and so on. With dialogs over one
    another, the focus therefore ends on the control of the page that opened the first one, in whatever order they
    close, and also when an open dialog leaves the page;
  - it is gone or cannot take the focus, and the dialog it is in is still open: that dialog gets the focus;
  - otherwise (loading, disabled, hidden or removed) the focus waits on the nearest element around it and moves on to it
    as soon as it can, unless the person has moved on.
- The focus never goes into a dialog that has closed, and never leaves the dialog on top: one that closes under it, or
  as it opens, leaves the focus where it is.
- Only the modal, drawer, confirm, lightbox or command palette on top can be used. Each one under it has the `inert`
  attribute until it is on top again: Tab, Enter, a press and a screen reader do not reach it. An `inert` that the page
  has set before the dialog came under another one stays as it was; one that the page sets while the dialog is already
  under another one is taken away when the dialog is on top again. The panels of the dialog on top (a popover, a select, a date or time picker) are drawn
  inside that dialog and can be used. A `<dialog>` that the page opens without these components is not part of this.
- The page does not scroll behind the dialog. Nested modals lock the page once and release it when the last one closes.
- `afterClose` is emitted once the dialog has closed.
- `footer`: omitted, the footer is Cancel (default button) and OK (primary, spinning while `confirmLoading`), 8px apart,
  right aligned. `null` or `false` hides it (in Blade only `false`: `null` counts as left out); the `footer` slot replaces it.
- `okType="danger"` is a filled red button; `okType="default"` is a plain one.
- `width` is a number in pixels or any CSS length, `100%` included. It never exceeds the viewport width minus 32px.
- `wrapClassName` is added to the root `<dialog>`; `class` and `style` on the component go to the panel.
- `fullscreen` makes the panel fill the viewport: no width, top offset, margin or radius, a flex column whose body takes
  the remaining height and scrolls, with the header and the footer in place.
- `bodyStyle` is an object of CSS properties set on the body element.
- React Native and Flutter: the promise or future of `onOk` counts as above. Cancel, the close button, the dark area and the back
  gesture do nothing until it settles.

## Blade: a dialog that is open after a reload

`open` renders the dialog open, for example after a refused form. No press opened it, so there is no control for the focus to go back to. `opener` is the id of
that control: it gets the focus when the dialog closes, also when something else on the page had taken the focus on load. A dialog that a press opens still gives
the focus back to what was pressed; `opener` is only for when nothing was.

## Expressive

Under `data-motion="expressive"` the panel pops in (`animate-pop-in`, 220ms, spring) and the dark area fades in over 200ms. Under `data-look="expressive"` nothing changes. There is no exit animation.
