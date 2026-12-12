---
id: icon
status: beta
summary: Single-path SVG icon, looked up by name in the icon registry or drawn from a raw path.
anatomy: [root]
api:
  props:
    icon: { type: string, default: reload-alert }
    path: { type: string, since: 2.0.0 }
    size: { type: string | number, since: 2.0.0 }
  slots: []
  events: []
states: [idle]
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fixed, min_width: 24px, height: 24px }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Icon

Renders `SvgIcon` from `@jamescoyle/vue-icon` (an optional peer, required once this component is used) with
type `mdi` and the class `cms-icon`. The icon takes the current text colour.

## Resolving the path

1. `path` wins when it is set: a raw SVG path for a 24 by 24 view box.
2. Otherwise `icon` is looked up in the registry passed to the plugin: `app.use(IspaElement, { icons })`.
   The package ships no icon map.
3. An unknown name falls back to the registry entry `reload-alert` when the application registered one.
   With no fallback registered, nothing is rendered. Development builds warn once per unknown name.
4. An empty `icon` with no `path` renders nothing.

## Size

`size` sets the width and height in pixels, or any CSS length as a string. The default is 24.

## Accessibility

The icon is decorative and has no name of its own. Give the control around it a visible label or an `aria-label`.
Attributes such as `aria-hidden` fall through to the `svg`.
