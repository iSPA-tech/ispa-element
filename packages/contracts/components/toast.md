---
id: toast
status: beta
summary: Host for short messages that stack in a corner and leave by themselves, raised from code with message or useToast.
anatomy: [root, toast, icon, content, dismiss, announcer]
api:
  props: {}
  slots: []
  events: []
states: [idle, hover, focus-visible, paused, leaving]
keyboard:
  - { keys: [Tab], action: move to a toast's dismiss button }
  - { keys: [Escape], action: dismiss the toast that holds the focus }
  - { keys: [Enter, Space], action: dismiss with the focused dismiss button }
aria:
  role: status
  attributes: [aria-live, aria-atomic, aria-label]
motion:
  - part: toast
    property: [opacity, transform]
    duration: slow
    curve: smooth
    reduced: appears at once
  - part: toast
    property: [opacity]
    duration: fast
    curve: standard
    reduced: disappears at once
  - part: icon
    property: [rotate]
    duration: 1s
    curve: linear
    reduced: the loading ring stands still
footprint: { width: fixed, min_width: 'full width up to 640px, 384px from 640px' }
strings:
  ispa.toast.dismiss: Dismiss
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: message
---

# Toast

## Set up

Put one `<i-toast />` near the application root. It renders nothing until a message is raised.

## Raise a message

```ts
import { message } from '@ispa-tech/element-vue'   // or: const message = useToast()

message.success('Saved')                 // 3 seconds
message.error('Could not save', 8)       // 8 seconds
const close = message.loading('Uploading', 0)   // 0 keeps it until closed
close()
```

`message` has `success`, `error`, `warning`, `info` and `loading`, each `(content, duration = 3, onClose?)` with
the duration in seconds, and each returns a function that closes that message. `onClose` is called when the
message leaves; it may also be the second argument, or `onClose` in the object form. This is the ant-design-vue `message` signature, so a page
changes only its import. The object form works too:

```ts
message.loading({ content: 'Publishing', key: 'publish', duration: 0 })
message.success({ content: 'Published', key: 'publish' })   // replaces the first one in place
message.destroy('publish')   // or message.destroy() for all
```

`content` is a string, or a VNode when the message needs a link or an Undo button.

Messages raised before the host is mounted (a router guard that fails early) wait for it: their timers start
when the host appears.

## Behaviour

- At most five show; a sixth removes the oldest.
- The timer of a message stops while the pointer is over it or the focus is inside it, and continues with the
  time that was left.
- Each message has a dismiss button. Escape dismisses the message that holds the focus. On a touch screen a
  swipe to the right dismisses.
- Position: bottom right from 640px; full width along the bottom on a phone.
- Focus is never lost: when the message that holds the focus is dismissed, the focus moves to the next message's
  dismiss button, or to the previous one. When none is left it returns to the element that had the focus before
  the stack.

## Accessibility

The host keeps two hidden live regions. A new message is copied into the polite one, or into the assertive one
when it is an error, so a screen reader announces errors at once and everything else when it is free.
The visible messages are not live regions themselves; they stay reachable for reading and for their buttons.

Do not put the only way to do something in a toast: it leaves. An Undo is fine when the page also offers one.

## Reduced motion

Messages appear and disappear without movement, and the loading ring stands still.

## Expressive

Under `data-motion="expressive"` a toast slides in over 280ms and the stack reflows with a `transform` transition (`duration-base`) when one leaves. Under `data-look="expressive"` its card is a frosted surface.
