---
id: confirm
status: beta
summary: Host for confirmation dialogs raised from code, with a title, a message, and OK and Cancel buttons.
anatomy: [root, icon, title, content, actions, cancel, ok]
api:
  props: {}
  slots: []
  events: []
states: [closed, open, loading]
keyboard:
  - { keys: [Escape], action: cancel and close the dialog }
  - { keys: [Enter], action: 'confirm, with the focus on OK when the dialog opens' }
  - { keys: [Tab], action: 'move between Cancel and OK; the focus stays inside the dialog' }
aria:
  role: alertdialog
  attributes: [aria-labelledby, aria-describedby, aria-busy]
motion:
  - part: root
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: '416px, the viewport width minus 32px on a phone' }
strings:
  ispa.confirm.ok: OK
  ispa.confirm.cancel: Cancel
depends_on: [button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: Modal.confirm
---

# Confirm

## Set up

Put one `<i-confirm />` near the application root, next to `<i-toast />`.

## Ask

```ts
import { confirm } from '@ispa-tech/element-vue'   // or: import { Modal } ... Modal.confirm(...)

confirm({
  title: 'Delete this post?',
  content: 'It cannot be restored.',
  okText: 'Delete',
  okType: 'danger',
  onOk: () => api.delete(id),   // a promise keeps the OK button loading
})
```

The options are the ones of ant-design-vue's `Modal.confirm`, so a page changes only its import (the package
also exports `Modal` with `confirm`):

| Option | Meaning |
|---|---|
| `title`, `content` | A string or a VNode |
| `okText`, `cancelText` | Button labels; the defaults are the strings `ispa.confirm.ok` and `ispa.confirm.cancel` |
| `okType` | `primary` (default) or `danger` |
| `okButtonProps` | `{ danger, disabled }` |
| `onOk` | Called on OK. When it returns a promise, OK shows a spinner until the promise settles |
| `onCancel` | Called on Cancel and on Escape |
| `okCancel` | `false` leaves the Cancel button out |
| `type` | The icon: `confirm` (default), `info`, `success`, `warning` or `error` |

`Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the same dialog with that icon and one
button, for a message the person must acknowledge. Escape still closes it and calls `onCancel`.

`confirm()` returns `{ destroy, update }`: `destroy()` closes the dialog without calling anything, and
`update(options)` changes it while it is open. A dialog raised before the host is mounted opens when the host
appears. A second dialog raised while one is open shows on top; the first comes back when it closes.

## Behavior

- It is a native `<dialog>` opened as a modal: the page behind cannot be used, and the focus stays inside.
- The focus starts on OK. Enter confirms, Escape cancels. A click outside does nothing.
- When the promise from `onOk` resolves, the dialog closes. When it rejects, the dialog stays open, the spinner
  stops, and the rejection is handled: nothing is thrown.
- While `onOk` is pending, Cancel and Escape do nothing.
- When the dialog closes, the focus returns to the element that had it before.

## Expressive

Under `data-motion="expressive"` the dialog pops in (`animate-pop-in`, 220ms, spring). Under `data-look="expressive"` it is a frosted surface. There is no exit animation.
