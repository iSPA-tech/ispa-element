---
id: empty
status: beta
summary: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
anatomy: [root, icon, title, description, action]
api:
  props:
    icon: { type: string, default: inbox-outline }
    title: { type: string, default: '' }
    description: { type: string, default: '' }
    simple: { type: boolean, default: false }
  slots: [action]
  events: []
states: [idle]
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fluid, height: '130px with a title only: 100px image area, 8px gap and a 22px title, no vertical padding; simple 70px with a 40px image area, as the empty of a table' }
strings:
  ispa.empty.title: Nothing here yet
depends_on: [icon]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Empty

Say what is missing and what the person can do about it.

- `title`: what this place holds when it is not empty, or that nothing matched. Without it the string
  `ispa.empty.title` ("Nothing here yet") shows.
- `description`: one sentence on why it is empty or what to do next.
- `action` slot: one primary action, such as "Add a post" or "Clear filters". More than one splits attention.
- `icon`: a name from the icon registry. The default, `inbox-outline`, is drawn without registration in Vue, React, Svelte and Astro, and an application that registers an icon under that name gets its own. Blade reads it from `config('ispa-element.icons')`, which ships with it.

The icon is decorative. The title is a paragraph, not a heading: an empty state sits inside a section that
already has one.

For a first-use screen, name the thing ("No posts yet") and offer to create it. For an empty search, say so
("No posts match these filters") and offer to clear the filters; "Nothing here yet" would be wrong there.

## Expressive

Under `data-motion="expressive"` the empty state fades and scales in (`animate-pop-in`, 240ms). Blade twin the same.
