---
id: notification
status: beta
summary: Host for notifications with a title, a description and an optional action, raised from code and stacked in a corner of the screen.
anatomy: [root, stack, notification, icon, title, description, action, dismiss, announcer]
api:
  props: {}
  slots: []
  events: []
states: [idle, hover, focus-visible, paused, leaving]
keyboard:
  - { keys: [Tab], action: move to a notification's action and dismiss button }
  - { keys: [Escape], action: dismiss the notification that holds the focus }
  - { keys: [Enter, Space], action: dismiss with the focused dismiss button }
aria:
  role: status
  attributes: [aria-live, aria-atomic, aria-label]
motion:
  - part: notification
    property: [opacity, transform]
    duration: slow
    curve: smooth
    reduced: appears at once
footprint: { width: fixed, min_width: 'full width up to 640px, 384px from 640px' }
strings:
  ispa.notification.dismiss: Dismiss
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Notification

A notification is longer than a toast: a title, an optional description, and an optional action. Use `message`
(the toast) for one line of feedback.

## Set up

Put one `<i-notification />` near the application root, next to `<i-toast />`.

## Raise a notification

```ts
import { notification } from '@ispa-tech/element-vue'

notification.success({ message: 'Backup finished', description: 'Saved 214 files.' })
notification.open({ message: 'New version', description: 'Reload to update.', key: 'update', duration: 0 })
notification.close('update')
notification.destroy()
```

`open`, `success`, `error`, `warning` and `info` take one object:

| Field | Meaning |
|---|---|
| `message` | The title: a string or a VNode |
| `description` | Text under the title: a string or a VNode (optional) |
| `duration` | Seconds on screen, default 4.5 (an error stays); `0` or `null` keeps it until it is closed |
| `key` | A second call with the same key replaces the notification in place |
| `placement` | `topRight` (default), `topLeft`, `top`, `bottomRight`, `bottomLeft`, `bottom` |
| `btn` | An action under the description: a VNode, or a function that returns one |
| `onClose` | Called when the notification leaves |

`close(key)` closes one; `destroy()` closes all. Notifications raised before the host is mounted wait for it.

## Behavior

- At most eight show. A ninth removes the oldest timed one first, then the oldest one that stays; an error goes last.
- On a touch screen a swipe to the right dismisses.
- The timer stops while the pointer is over a notification or the focus is inside it, each on its own.
- While a modal dialog is open the host lives inside the dialog on top (as a manual popover, so the dialog's box neither moves
  nor cuts it) and goes back when it closes. Everything outside an open modal dialog is covered and inert, so this is what
  keeps a message raised by a failed save readable and its buttons usable. Escape on a message does not close the dialog.
- Escape dismisses the notification that holds the focus, and the focus moves to the next one, or back to where
  it was before.
- On a phone every placement is full width, at the top or the bottom.

## Accessibility

Two hidden live regions announce each notification once: `error` assertively, the others politely. The
announcement is the title followed by the description. Several raised together are announced one after the other.

## Expressive

Under `data-motion="expressive"` a notification slides in over 280ms. Under `data-look="expressive"` its card is a frosted surface.
