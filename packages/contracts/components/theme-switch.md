---
id: theme-switch
status: beta
summary: Choose light, dark or the system theme, remembered in the browser; or one button that flips between light and dark.
anatomy: [root, option, icon]
api:
  props:
    variant: { type: string, default: segmented, values: [segmented, toggle] }
    label: { type: string, default: '' }
  slots: []
  events: [change]
states: [idle, hover, focus-visible, selected]
keyboard:
  - { keys: [ArrowRight, ArrowDown], action: 'segmented: choose the next theme and move the focus to it', wraps: true }
  - { keys: [ArrowLeft, ArrowUp], action: 'segmented: choose the previous theme and move the focus to it', wraps: true }
  - { keys: [Home], action: 'segmented: choose the first theme' }
  - { keys: [End], action: 'segmented: choose the last theme' }
  - { keys: [Space, Enter], action: 'segmented: choose the focused theme; toggle: switch between light and dark' }
  - { keys: [Tab], action: 'segmented: enter the group on the chosen theme, then leave it' }
aria:
  role: radiogroup
  item_role: radio
  attributes: [aria-checked, aria-label, aria-pressed]
motion:
  - { part: option, property: [color, background-color], duration: fast, curve: --ease-standard, reduced: changes at once }
  - { part: root, property: [clip-path], duration: 400ms, curve: ease-in-out, reduced: the theme changes at once }
footprint: { width: fixed, height: 'segmented: three 28px options in a 36px track, 92px wide; toggle: a 36px square' }
strings:
  ispa.theme-switch.label: Theme
  ispa.theme-switch.light: Light
  ispa.theme-switch.dark: Dark
  ispa.theme-switch.system: System
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Theme switch

For the header or footer of a public site.

- `variant="segmented"` (default): three icon buttons in a `radiogroup` named by `label` ("Theme"): Light, Dark, System. Each
  button has its name as `aria-label` and `title`.
- `variant="toggle"`: one button, named `label: Dark`, with `aria-pressed` while the dark theme is shown. A press switches
  to light or dark, whichever is not shown now, and the choice is then fixed (no longer `system`).
- The choice is kept in `localStorage['ispa.theme']` as `light`, `dark` or `system` (the default). The component puts the
  resolved theme on `<html data-theme="light|dark">`; the dark tokens answer to `data-theme="dark"`.
- With `system` the page follows the OS while it is open, and switches when the OS does. That is not a choice of the person, so nothing is stored.
- A choice made in one tab is shown in the other open tabs of the site, which share the stored choice. `change` is raised only in the tab where it was made.
- Only a page with a theme switch, or one that called `watchTheme`, follows another tab. `watchTheme` also shows the choice; the callback only hears of it.
- Several switches on one page (header and footer) stay in step: each follows `applyTheme` and `showTheme` (which does not store)
  through the window event `ispa-theme`.
- Event `change` (Vue) carries the choice, and so does the prop `onChange` in React. Blade raises `change` on the root with the choice in `detail`.
- Blocked storage is ignored: the theme still changes, but is not remembered.

## First paint

The component only changes the theme when a person presses it; a press on the choice that is already marked applies it when
the page does not have it yet. To apply the stored theme before the first paint, so a
visitor who chose dark does not see a light flash:

- Blade: put `<x-ispa::theme-head />` in `<head>`, before the stylesheet. It prints an inline script (under 400 bytes) that
  only sets `data-theme`. With a Content-Security-Policy pass the nonce: `<x-ispa::theme-head nonce="{{ $nonce }}" />`.
- Vue: call `applyTheme(readTheme())` in the app entry, before `mount`. Both functions come from `@ispa-tech/element-vue`, from the release after
  2026.12.25. In an earlier release, import them from `@ispa-tech/element-core` and add that package to your own dependencies at the same version.
- React: the same two functions from `@ispa-tech/element-react` in the app entry, before `render`. A page that a server draws needs a script in
  `<head>` instead.

## Expressive

Under `data-motion="expressive"`, where the browser has `document.startViewTransition` and the OS does not ask for reduced
motion, the new theme grows from the centre of the pressed button as a circle (400ms). Without it the theme changes at once.
