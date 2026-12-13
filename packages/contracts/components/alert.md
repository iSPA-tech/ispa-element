---
id: alert
status: beta
summary: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
anatomy: [root, icon, title, message, action, dismiss]
api:
  props:
    modelValue: { type: boolean, default: true }
    variant: { type: string, default: default, values: [default, info, success, warning, danger, error], deprecated_alias: type }
    title: { type: string, default: '' }
    dismissible: { type: boolean, default: false, deprecated_alias: dismiss }
    accent: { type: boolean, default: false }
    message: { type: string, default: '' }
    description: { type: string, default: '' }
    showIcon: { type: boolean, default: true }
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
footprint: { width: fluid, height: '40px with a message only, 88px with a title and a description, no outer margin (Ant Design Vue 4 alert)' }
strings:
  ispa.alert.dismiss: Dismiss
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-alert
  props: { type: variant, message: message, description: description, showIcon: showIcon, closable: dismissible }
  events: { close: close }
  slots: { message: title, description: default, action: action }
  unsupported: [banner, closeText, closeIcon, icon, afterClose]
---

# Alert

## Variants

`default` is neutral (sunken surface). `info`, `success`, `warning` and `danger` use the soft status fill with
ink text. An unknown variant renders as `default`. `accent` adds a left border in the variant colour.

## Role

`danger` and `warning` use `role="alert"`, so assistive technology announces them at once. The others use
`role="status"`. Use `danger` and `warning` for things the person must act on, not for decoration.

## Visibility

`modelValue` shows or hides the alert (`v-model`). The dismiss button hides it, then emits `update:modelValue`
with `false` and `close` with the click event. The alert also hides itself when no `v-model` is bound.

## Content

- `title` (or the `title` slot) is a short heading. It is rendered as text; 0.x rendered it as HTML.
- The default slot is the message.
- The icon follows the variant and is decorative. `showIcon` set to false leaves it out.
- The `action` slot sits at the end of the alert, before the dismiss button: a link or a small button.

## Coming from ant-design

`a-alert` pages keep their props. `type="error"` is the `danger` variant. `message` and `description` are the
ant-design texts: with a description (or content in the default slot), `message` is the heading; alone, it is
the message itself, in normal weight, as ant-design shows it. `closable` is `dismissible`.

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
