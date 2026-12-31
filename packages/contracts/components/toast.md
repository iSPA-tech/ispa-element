---
id: toast
status: beta
summary: Host for short messages that stack in a corner and leave by themselves, raised from code with message or useToast.
anatomy: [root, toast, icon, content, action, dismiss, announcer]
api:
  props: {}
  slots: []
  events: []
states: [idle, hover, focus-visible, paused, leaving]
keyboard:
  - { keys: [Tab], action: "move to a toast's action button, when it has one, and then to its dismiss button" }
  - { keys: [Escape], action: dismiss the toast that holds the focus }
  - { keys: [Enter, Space], action: "run the action with the focused action button, or dismiss with the focused dismiss button" }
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
  ispa.toast.label: Messages
  ispa.toast.dismiss: Dismiss
  ispa.toast.count: '{count} times'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Toast

## Set up

Put one `<i-toast />` near the application root. It renders nothing until a message is raised.

React has the same two parts: one `<IToast />` near the root, inside `IspaProvider`, and `message` or `useToast()` from
`@ispa-tech/element-react`. `content` is any React content there. On a server a call does nothing, because its process
renders for many people.

## Raise a message

```ts
import { message } from '@ispa-tech/element-vue'   // or: const message = useToast()

message.success('Saved')                 // 3 seconds; an error stays by default
message.error('Could not save', 8)       // 8 seconds
const close = message.loading('Uploading', 0)   // 0 keeps it until closed
close()
```

`message` has `success`, `error`, `warning`, `info` and `loading`, each `(content, duration, onClose?)` with
the duration in seconds (3 by default, 0 for `error`, which stays until dismissed), and each returns a function that closes that message. `onClose` is called when the
message leaves; it may also be the second argument, or `onClose` in the object form. The object form works too:

```ts
message.loading({ content: 'Publishing', key: 'publish', duration: 0 })
message.success({ content: 'Published', key: 'publish' })   // replaces the first one in place
message.destroy('publish')   // or message.destroy() for all
```

`content` is a string, or a VNode when the message needs a link or an Undo button.

A message can carry a text button, `action`:

```ts
message.success({ content: 'Post deleted', action: { label: 'Undo', onClick: restore } })
```

`action` is `{ label, onClick?, event? }`. The button sits before the dismiss button. Activating it calls `onClick`,
then dispatches a `CustomEvent` named `event` on `window`, then dismisses the message. Blade and Alpine cannot pass a
function, so there the action is `{ label, event }` and the page listens for the event:

```html
<div x-data x-on:post-undo.window="restore()">
  <button x-on:click="$ispaToast.success({ content: 'Post deleted', action: { label: 'Undo', event: 'post-undo' } })">Delete</button>
</div>
```

Messages raised before the host is mounted (a router guard that fails early) wait for it: their timers start
when the host appears.

## Behaviour

- At most three show, two below 640px; the limit follows the window as it crosses that width. The others are not
  lost: they wait and show oldest first as places free up, and the timer of a message starts when it shows. An error
  that stays counts like any other. When the window narrows, the newest messages go back to wait with the time they
  had left (one under the pointer or holding the focus stays).
- The close function, `message.destroy(key)` and a replace by key work on a waiting message too. Closing it calls
  its `onClose` although it never showed.
- A message with the same type and the same text as one shown or waiting is not added again: the first shows `×2`
  (read out as "2 times") and its timer starts over. Its close function closes the one message, and every
  `onClose` is called. A message with a `key`, a VNode as content, an `action` or the `loading` type is never counted
  onto another, and `merge: false` in the object form keeps a message on its own.
- The timer of a message stops while a mouse or a pen is over it or the focus is inside it, and continues with the
  time that was left. The two are independent (the pointer leaving does not restart it while the focus is inside), and a
  message replaced by key keeps them.
- A message with an action stays at least 10 seconds (a longer duration is kept, `0` stays until dismissed), and it is
  never removed while the focus is inside it, so the button cannot leave while it is being reached.
- Each message has a dismiss button. Escape dismisses the message that holds the focus. On a touch screen a
  swipe to the right dismisses.
- While a modal dialog is open the host lives inside the dialog on top (as a manual popover, so the dialog's box neither moves
  nor cuts it) and goes back when it closes. Everything outside an open modal dialog is covered and inert, so this is what
  keeps a message raised by a failed save readable and its buttons usable. Escape on a message does not close the dialog.
- Position: bottom right from 640px; full width along the bottom on a phone.
- Focus is never lost: when the message that holds the focus is dismissed, the focus moves to the next message's
  dismiss button, or to the previous one. When none is left it returns to the element that had the focus before
  the stack.

## Accessibility

The host keeps two hidden live regions. A new message is copied into the polite one, or into the assertive one
when it is an error, so a screen reader announces errors at once and everything else when it is free.
Several messages raised together are written one after the other, about 150ms apart, so each is announced.
The visible messages are not live regions themselves; they stay reachable for reading and for their buttons. While there is one, their list is
a landmark (`role="region"`, named by the string `ispa.toast.label`), so a person who hears of a message can go to its button. Without messages there is none.

Do not put the only way to do something in a toast: it leaves. An Undo is fine when the page also offers one. The
action label is plain text; it is not announced twice, because the live regions read only the message.

## Reduced motion

Messages appear and disappear without movement, and the loading ring stands still.

## Expressive

Under `data-motion="expressive"` a toast slides in over 280ms and the stack reflows with a `transform` transition (`duration-base`) when one leaves. Under `data-look="expressive"` its card is a frosted surface.
