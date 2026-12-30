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
    headingLevel: { type: number, default: 2 }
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
---

# Result

What happened, in one glance, and what to do next.

- `status` picks the icon and its colour: `success`, `error`, `info`, `warning`. `404` and `403` use the warning
  icon, `500` the error icon; there are no illustrations.
- `title` is the outcome, `subTitle` one line of explanation. Both have a slot of the same name.
- `extra` holds the next actions, centred under the text. The default slot is for more detail, in a sunken block.

The title is a heading of level 2. On a page where the result is the whole content, give the page its own
level 1 heading, or set `headingLevel` to 1 so that the title is that heading. `headingLevel` takes 1 to 6 (any other
number is 2), follows the outline of the page and does not change the look. It is a prop of Vue; the other
adapters always draw a level 2.
