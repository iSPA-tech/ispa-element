---
id: alert
status: beta
summary: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
anatomy: [root, icon, title, message, action, dismiss]
api:
  props:
    modelValue: { type: boolean, default: true }
    variant: { type: string, default: default, values: [default, info, success, warning, danger, error, none], deprecated_alias: type }
    title: { type: string, default: '' }
    dismissible: { type: boolean, default: false, deprecated_alias: dismiss }
    accent: { type: boolean, default: false }
    message: { type: string, default: '' }
    description: { type: string, default: '' }
    showIcon: { type: boolean, default: true }
    headingLevel: { type: number, default: 3 }
  slots: [default, title, action]
  events: [update:modelValue, close]
states: [idle, hidden]
keyboard:
  - { keys: [Tab], action: move to the dismiss button }
  - { keys: [Enter, Space], action: dismiss the alert }
aria:
  role: alert
  attributes: [aria-label]
motion: []
footprint: { width: fluid, height: '40px with a message only, 88px with a title and a description, no outer margin' }
strings:
  ispa.alert.dismiss: Dismiss
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Alert

## Variants

`default` is neutral (sunken surface). `info`, `success`, `warning` and `danger` use the soft status fill with
ink text. An unknown variant renders as `default`. `accent` adds a left border in the variant colour.

`none` has no colours, for a class of the page: that class sets the background and the text. The icon is the one of `default`.

## Role

`danger` and `warning` use `role="alert"`, so assistive technology announces them at once. The others use
`role="status"`. Use `danger` and `warning` for things the person must act on, not for decoration.

## Visibility

`modelValue` shows or hides the alert (`v-model`). The dismiss button hides it (the focus goes back to where it came from), then emits `update:modelValue`
with `false` and `close` with the click event. The alert also hides itself when no `v-model` is bound.

## Content

- `title` (or the `title` slot) is a short heading. It is rendered as text; 0.x rendered it as HTML.
- The title is a level 3 heading. `headingLevel` (1 to 6, any other value is 3) puts it in the outline of the page: 2 for an alert right under
  the title of the page. The size does not change.
- The default slot is the message.
- The icon follows the variant and is decorative. `showIcon` set to false leaves it out.
- The `action` slot sits at the end of the alert, before the dismiss button: a link or a small button.

## Spacing

The alert keeps the 0.x bottom margin (`mb-2`), because existing pages rely on it.

## Replacing 0.x

| 0.x prop | 2.x |
|---|---|
| `type` | `variant` (`type` still works) |
| `dismiss` | `dismissible` (`dismiss` still works) |
| `dismissText` | removed; the button's name is the string `ispa.alert.dismiss` |
| `autoDismiss`, `href`, `hrefText`, `hrefTarget`, `icon`, `noIcon` | removed; no page used them. Put a link in the message, and use a toast for messages that leave by themselves |

When both the new prop and its alias are given, the new prop wins.
