---
id: confirm
status: beta
summary: Host for confirmation dialogs raised from code, with a title, a message, and OK and Cancel buttons.
anatomy: [root, icon, title, content, confirm-text, field, actions, cancel, ok]
api:
  props: {}
  slots: []
  events: []
states: [closed, open, loading]
keyboard:
  - { keys: [Escape], action: cancel and close the dialog }
  - { keys: [Enter], action: 'press the focused button; the focus starts on OK, or on Cancel when the action is destructive' }
  - { keys: [Enter], action: 'in the field of a dialog with confirmText: confirm only when the text matches, otherwise nothing' }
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
  ispa.confirm.type-to-confirm: Type {text} to confirm
depends_on: [button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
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

The package also exports `Modal` with `confirm`. In React the parts are `<IConfirm />` and `confirm` from
`@ispa-tech/element-react`; there is no `Modal` object, and `type` with `okCancel: false` gives the message with one
button. There the texts and the labels are any React content, and on a server a call does nothing. The options:

| Option | Meaning |
|---|---|
| `title`, `content` | A string or a VNode |
| `okText`, `cancelText` | Button labels; the defaults are the strings `ispa.confirm.ok` and `ispa.confirm.cancel` |
| `okType` | `primary` (default) or `danger` |
| `okButtonProps` | `{ danger, disabled }` |
| `onOk` | Called on OK. When it returns a promise, OK shows a spinner until the promise settles |
| `onCancel` | Called on Cancel and on Escape |
| `afterClose` | Called once after the dialog has closed, whatever closed it; see Move the focus. In Vue and React |
| `okCancel` | `false` leaves the Cancel button out |
| `confirmText` | A text the person must type before OK is enabled; see Type to confirm |
| `type` | The icon: `confirm` (default), `info`, `success`, `warning` or `error` |

`Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the same dialog with that icon and one
button, for a message the person must acknowledge. Escape still closes it and calls `onCancel`.

`confirm()` returns `{ destroy, update }`: `destroy()` closes the dialog without calling anything, and
`update(options)` changes it while it is open. A dialog raised before the host is mounted opens when the host
appears. A second dialog raised while one is open shows on top; the first comes back when it closes.

## Blade and Alpine

Blade has no `confirm` tag. `@ispa-tech/element-alpine` gives the same dialog in two forms. Put `x-ispa-confirm` on a submit button or a link: the
click asks first, Cancel stops it and OK lets it through. `.danger` makes OK red. The element must be inside an Alpine component, so add `x-data`
when it is not: without one the click goes through and nothing is asked.

```blade
<x-ispa::button native-type="submit" x-data x-ispa-confirm.danger="'Delete this post?'">Delete</x-ispa::button>
```

For a title and a text of its own on OK, give an object with the options of `$ispaConfirm`:

```blade
<x-ispa::button native-type="submit" x-data x-ispa-confirm.danger="{ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete' }">Delete</x-ispa::button>
```

The value is an Alpine expression, so text that a person typed must never be the whole value or stand unescaped inside its quotes: it could run as code. With values of PHP, let Laravel write the object, so that a quote in a title stays text: `x-ispa-confirm.danger="{{ Js::from(['title' => 'Delete '.$post->title.'?', 'okText' => 'Delete']) }}"`.

In script, `$ispaConfirm` returns a promise that resolves `true` on OK and `false` on Cancel or Escape:

```html
<button type="button" x-data x-on:click="await $ispaConfirm({ title: 'Publish now?', content: 'Readers see it at once.', okText: 'Publish' }) && publish()">Publish</button>
```

The options are `title`, `content`, `okText`, `cancelText`, `danger` and `confirmText`. There is no `okType`, `onOk` or `onCancel`.

## Type to confirm

```ts
confirm({
  title: 'Delete the site "my-site"?',
  content: 'Its pages and files are removed for good.',
  okText: 'Delete site',
  okType: 'danger',
  confirmText: 'my-site',
  onOk: () => api.deleteSite(id),
})
```

With `confirmText` the dialog shows a text field under the message, labelled "Type my-site to confirm" (the string
`ispa.confirm.type-to-confirm`, with the text in bold). The focus starts in the field instead of on OK. OK stays
disabled until the field, trimmed at both ends, equals `confirmText` trimmed at both ends; the match is exact,
including case. How the marks of a letter are stored makes no difference. Enter in the field confirms only when the text matches and does nothing before; an Enter that ends an input method's word does nothing. A `confirmText` that is
empty after trimming asks for nothing. Each dialog starts with an empty field. In Alpine the option is the same:
`$ispaConfirm({ ..., confirmText })`. The `danger` variant is the expected pairing.

## Move the focus

```ts
confirm({
  title: 'Delete "Dune"?',
  okType: 'danger',
  onOk: () => removeRow(id),                 // the button that opened the dialog goes with its row
  afterClose: () => heading.value?.focus(),  // an element with tabindex="-1"
})
```

In `onOk` and `onCancel` the dialog is still open, so the page behind it cannot take the focus. `afterClose` runs after the dialog has
closed and has given the focus back: after OK, Cancel, Escape and `destroy()`, and not while a rejected `onOk` keeps the dialog open.
When another dialog is still open it waits until the last one has closed; the calls then come in the order in which the dialogs closed.
It is an option of `confirm` and `Modal.*` in Vue and of `confirm` in React, with the name of the event of the [modal](modal.md).

## Behavior

- It is a native `<dialog>` opened as a modal: the page behind cannot be used, and the focus stays inside.
- The focus starts on OK, on Cancel when the action is destructive (in the field with `confirmText`). Enter presses
  the focused button, Escape cancels. A click outside does nothing.
- When the promise from `onOk` resolves, the dialog closes. When it rejects, the dialog stays open, the spinner
  stops, and the rejection is handled: nothing is thrown.
- Recovery: after a failure the person can press OK again or cancel (Cancel or Escape), and the focus is on one of the
  two buttons. The dialog shows no error of its own; the page does. A synchronous throw from `onOk` is the same.
- While `onOk` is pending, Cancel and Escape do nothing, however often Escape is pressed. Each dialog has its own pending
  state: one that waits under a second dialog is still busy when it comes back.
- The page does not scroll behind the dialog.
- When the dialog closes, the focus returns to the control that opened it, by the rules of the [modal](modal.md).

## Expressive

Under `data-motion="expressive"` the dialog pops in (`animate-pop-in`, 220ms, spring). Under `data-look="expressive"` it is a frosted surface. There is no exit animation.
