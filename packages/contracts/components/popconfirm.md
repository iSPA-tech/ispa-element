---
id: popconfirm
status: beta
summary: Small confirmation that opens beside the element that was clicked, with OK and Cancel.
anatomy: [trigger, root, icon, title, description, actions, cancel, ok]
api:
  props:
    title: { type: string, default: '' }
    description: { type: string, default: '' }
    okText: { type: string, default: '' }
    cancelText: { type: string, default: '' }
    okType: { type: string, default: primary, values: [primary, danger, default] }
    okButtonProps: { type: object }
    disabled: { type: boolean, default: false }
    placement: { type: string, default: top, values: [top, topLeft, topRight, bottom, bottomLeft, bottomRight, left, leftTop, leftBottom, right, rightTop, rightBottom] }
    open: { type: boolean }
  slots: [default, title, description]
  events: [confirm, cancel, openChange, 'update:open']
states: [closed, open, loading]
keyboard:
  - { keys: [Enter, Space], action: 'on the trigger, open the confirmation' }
  - { keys: [Enter], action: 'press the focused button; the focus starts on OK, or on Cancel when the action is destructive' }
  - { keys: [Escape], action: close and return the focus to the trigger }
  - { keys: [Tab], action: move between Cancel and OK; the focus stays inside }
aria:
  role: dialog
  attributes: [aria-labelledby, aria-describedby, aria-haspopup, aria-expanded]
motion:
  - part: root
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: 'the content, at most 320px' }
strings:
  ispa.popconfirm.ok: OK
  ispa.popconfirm.cancel: Cancel
depends_on: [button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Popconfirm

Wrap the element that starts a small, reversible-or-not action. A click on it opens the confirmation beside it.

```vue
<i-popconfirm title="Delete this tag?" ok-text="Delete" ok-type="danger" @confirm="remove(tag)">
  <i-button variant="danger">Delete</i-button>
</i-popconfirm>
```

`okButtonProps` takes `{ danger, disabled }`. With `disabled`, a click on
the trigger opens nothing. Use `confirm()` (the modal dialog) when the question needs more than one sentence.

## Behavior

- The trigger keeps its place: no element is added around it.
- When it opens, the focus moves to OK, so Enter confirms; a destructive action (`okType` or `okButtonProps.danger`)
  starts on Cancel. Tab moves between Cancel and OK.
- Escape, Cancel and a click outside close it. Cancel emits `cancel`; Escape and a click outside only close.
- OK emits `confirm`. When the listener returns a promise, OK shows a spinner until it settles, then the
  popconfirm closes; when it rejects, the rejection is handled, the spinner stops and the popconfirm stays open.
  The focus then goes back to the button it started on: OK, or Cancel for a destructive action, so a second Enter
  after a failed delete does not delete again.
- When it closes, the focus returns to the trigger, unless it was closed by a press outside while the promise was pending:
  the person has moved on, and the focus stays where it is.
- Inside a dialog Escape closes the popconfirm only, not the dialog.
- With OK disabled the panel itself takes the focus, so Escape and Tab still work.

## Expressive

Under `data-motion="expressive"` the panel fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`, so a panel that flipped above its anchor grows from the bottom. Under `data-look="expressive"` it is a frosted surface (`bg-glass`, `backdrop-blur-md`, `inset-ring-glass-line`, `shadow-lift`). It has no exit animation: closing removes it at once, so no half-faded panel is left behind.
