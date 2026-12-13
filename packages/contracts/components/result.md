---
id: result
status: beta
summary: Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
anatomy: [root, icon, title, subtitle, extra, content]
api:
  props:
    status: { type: string, default: info, values: [success, error, info, warning, '404', '403', '500'] }
    title: { type: string, default: '' }
    subTitle: { type: string, default: '' }
  slots: [default, icon, title, subTitle, extra]
  events: []
states: [idle]
keyboard: []
aria:
  attributes: [aria-hidden]
motion: []
footprint: { width: fluid }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-result
  props: { status: status, title: title, subTitle: subTitle }
  slots: { icon: icon, title: title, subTitle: subTitle, extra: extra }
---

# Result

The ant-design `a-result`: what happened, in one glance, and what to do next.

- `status` picks the icon and its colour: `success`, `error`, `info`, `warning`. `404` and `403` use the warning
  icon, `500` the error icon; there are no illustrations.
- `title` is the outcome, `subTitle` one line of explanation. Both have a slot of the same name.
- `extra` holds the next actions, centred under the text. The default slot is for more detail, in a sunken block.

The title is a heading of level 2. On a page where the result is the whole content, give the page its own
level 1 heading.
