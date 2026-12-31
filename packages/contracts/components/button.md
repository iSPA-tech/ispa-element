---
id: button
status: beta
summary: Action button that also renders as a link, with colour variants, five sizes and a loading state.
anatomy: [root, spinner, icon, icon-slot, done-icon, done-text, left, label, right, glow, glow-sweep]
api:
  props:
    variant:
      type: string
      default: default
      values: [default, neutral, primary, ghost, muted, secondary, link, text, dashed, success, warning, danger, info, tone-success, tone-warning, tone-danger, tone-info, gray, red, yellow, green, blue, indigo, purple, pink, solid-green, solid-cyan, solid-yellow, solid-indigo, outline-green, outline-cyan]
    shape: { type: string, default: default, values: [default, flat, circle] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    loading: { type: boolean, default: false }
    disabled: { type: boolean, default: false }
    block: { type: boolean, default: false }
    as: { type: string, default: button, values: [button, a, router-link] }
    to: { type: string | object | array, default: null }
    href: { type: string, default: '' }
    nativeType: { type: string, default: button, values: [button, submit, reset] }
    ariaLabel: { type: string, default: '' }
    title: { type: string, default: '' }
    danger: { type: boolean, default: false }
    ghost: { type: boolean, default: false }
    icon: { type: object | function, default: null }
    glow: { type: boolean, default: false }
    done: { type: boolean }
    doneFor: { type: number, default: 0 }
  slots: [icon, left, default, right]
  events: [click, update:done]
deprecated:
  - { prop: variant, value: danger, replacement: danger, since: '2026.12.17' }
states: [idle, hover, focus-visible, disabled, loading, done]
keyboard:
  - { keys: [Enter, Space], action: 'activate the button; nothing while loading' }
  - { keys: [Enter], action: follow the link when rendered as a link }
aria:
  role: button
  attributes: [aria-disabled, aria-busy, aria-label]
motion:
  - part: root
    property: [background-color, color, opacity, box-shadow]
    duration: 150ms
    curve: cubic-bezier(0.4, 0, 0.2, 1)
    reduced: changes state at once
  - part: spinner
    property: [transform]
    duration: 1s
    curve: linear
    reduced: the tokens base rule clamps the turn to 0.01ms, so the ring no longer reads as moving
  - part: glow-sweep
    property: [rotate]
    duration: 4s
    curve: linear
    reduced: static ring
  - part: done-icon
    property: [scale, opacity]
    duration: 150ms
    curve: spring
    reduced: swaps at once
footprint: { width: fluid, height: '24px xs, 28px sm (compact), 32px base (default), 36px md, 40px lg, from the --control-h tokens' }
strings:
  ispa.button.done: Done
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Button

## Variants

- `default` and `neutral`: surface fill with a strong inset ring. The standard secondary action.
- `primary`: brand fill. One per view.
- `ghost`, `muted`, `secondary`: transparent until hovered.
- `success`, `warning`, `danger`, `info` (also `tone-*`): soft status fill with ink text.
- `gray`, `red`, `yellow`, `green`, `blue`, `indigo`, `purple`, `pink`: raw palette colours, kept for existing call sites.
- `solid-green`, `solid-cyan`, `solid-yellow`, `solid-indigo` (filled) and `outline-green`, `outline-cyan` (a coloured edge
  that fills on hover): kept for existing call sites.
- `link`: text in the brand colour, no fill. `text`: the full text colour, no edge, a soft fill on hover.
  `dashed`: a neutral button with a dashed edge.
- An unknown variant renders as `gray` in Vue and Blade, and as `default` in React, Svelte and Astro.

`danger` (boolean) is the way to mark a destructive action. It turns a `primary`, `default`, `dashed`, `ghost`, `text` or
`link` button red in its own style: filled, outlined or text. `ghost` removes the fill of a `primary`, `default` or `dashed` button and keeps the edge and text, for a
coloured background. Other variants ignore both.

### Deprecated: `variant="danger"`

Use the `danger` prop instead. The value keeps working and draws as before (a soft red fill with red text), with no
console warning. No `danger` combination gives that same soft look; the closest is `danger` on the `default` variant
(red edge and text on the surface). `tone-danger` draws the soft look too and is not deprecated.

## Size

`size` is `xs`, `sm`, `base` (default), `md` or `lg`. An unknown size is `base`.

## Shape

`shape` is `default` (a rounded corner), `flat` (no rounding) or `circle`.

- A `circle` button with an icon and no label is a real circle at every size: as wide as it is high, with the icon in the
  middle. It stays one while it loads. It has no text, so it needs a name: `ariaLabel` (or `aria-label`).
- A `circle` button with a label is a pill. So is one with `block`, which asks for the full width.
- "No label" is what the component can see: nothing in the slots `left`, `default` and `right` (in React and Svelte: no
  children). The icon goes in `icon`; an icon that is written as the label counts as a label, and so does hidden text beside it.
  In Svelte an empty `{#if}` counts as a label too: write one button with the label and one without.
- Plain HTML: CSS cannot see that text is missing, so the page adds `ispa-button--icon-only` beside `ispa-button--round`.

## Icon

The `icon` slot, or the `icon` prop with a VNode or a component (`:icon="h(SaveOutlined)"`), sits before the
label. While `loading`, the spinner takes its place.

## Done

`done` marks the action as finished. A check icon takes the place of the icon (or of the spinner), the button gets
`data-state="done"` and turns the success tone of its variant: filled green for `primary` and `solid-*`, a green edge
and text for `default`, `dashed`, green text for `ghost`, `text` and `link`, and the soft green fill for every other
variant. The label stays, and a visually hidden "Done" is added after it so the new state is in the button's name. A
disabled button keeps its disabled look.

- The page sets `done`, then clears it. `doneFor` (milliseconds, `0` by default) makes the button ask for that with
  `update:done` with `false` after that time, so `v-model:done` with `done-for="2000"` is a flash of confirmation.
- A button without an icon is as wide as its label. For the spinner or the check it grows by the icon and the gap (22px)
  over the base duration, and shrinks again afterwards, so what stands next to it moves by that much. A button with an
  icon of its own keeps one width in idle, loading and done, because the spinner and the check draw in the icon's place.
- This applies when the page passes `done` (even as `false`) or `doneFor`. Without either prop the button renders exactly
  as before, and the spinner appears at once.
- The check grows in from 60% over 150ms under the expressive motion preset; otherwise it appears at once.

## Rendered element

| Condition | Element |
|---|---|
| no `to` and no `href`, `as="button"` | `<button type="nativeType">` |
| `as="a"`, or `href` set without `to` | `<a href>` |
| `to` set, or `as="router-link"`, with the plugin option `router: true` and vue-router installed in the app | `RouterLink` |
| `to` set, or `as="router-link"`, otherwise | `<a>`; `href` is `to` when `to` is a string |

The package never imports vue-router. It uses the `RouterLink` component the application registered.

## Disabled and loading

A disabled and a loading button both set `aria-disabled="true"`, emit no `click`, follow no link and
submit no form, also not through the Enter key in a field of the form. A loading submit button also stops the `submit`
event of its own form, so the form is not sent again through another submit button or `requestSubmit()`. The click that
switches `loading` on still submits. A button with `formnovalidate` is stopped as well; `form.submit()` in a script raises no event and is not (the table "Ways to submit" in `form.md`). They differ in the focus:

- `disabled`: it ignores the pointer. A native button also gets `disabled`, and a link gets `tabindex="-1"`, so neither takes the focus.
- `loading`: no `disabled` and no `tabindex`. The person who pressed the button keeps the focus while the action runs, a
  screen reader can say that it is busy, and a tooltip on it still opens. The button sets `aria-busy="true"`, and a spinner replaces the `icon` slot. A loading button keeps its colour and only stops answering the pointer.

With both, `disabled` decides the focus. An adapter has to stop the click itself, before any other listener on the button. In
Blade the Alpine plugin does that for the whole page.

The button can only stop what happens once `loading` is on. Two `requestSubmit()` calls in the same task, before the page
has turned `loading` on, both reach the submit handler, so a handler that must run once keeps its own flag:

```ts
let saving = false
async function onSubmit() {
  if (saving) return
  saving = true
  try {
    await save()
  } finally {
    saving = false
  }
}
```

## Focus

The button adds no focus classes. The focus indicator is the outline from the tokens base rule
(`:focus-visible`), and the button must never remove it.

## Slots

Order inside the button: `icon` (or the spinner), `left`, `default`, `right`. An icon-only button needs `ariaLabel`.

## Glow

`glow` is for a call to action. A thin ring of light sits just outside an enabled button, drawn by a layer behind it that
is larger than the button, so the label and the hit area keep their size. The ring is decorative (`aria-hidden`).
`link`, `text`, disabled and loading buttons have none.

The ring needs `data-look="expressive"`, and it turns slowly (4 seconds a turn, on the `rotate` property only) under
`data-motion="expressive"`; under reduced motion it stays still. Without the switches the button renders exactly as it
does without the option. A parent with `overflow: hidden` clips the 3px the ring takes outside the button.

## Expressive

Under `data-motion="expressive"` an enabled button (not `link` or `text`) presses to `scale-[.97]` over 120ms and lifts 1px on hover. Under `data-look="expressive"` `primary` and `solid-*` buttons get `shadow-soft`, and `shadow-lift` on hover. Disabled and loading buttons do nothing. Nothing changes without the switches.
