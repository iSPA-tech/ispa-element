---
id: button
status: beta
summary: Action button that also renders as a link, with colour variants, five sizes and a loading state.
anatomy: [root, spinner, icon, left, label, right, glow, glow-sweep]
api:
  props:
    variant:
      type: string
      default: default
      values: [default, neutral, primary, ghost, muted, secondary, link, text, dashed, success, warning, danger, info, tone-success, tone-warning, tone-danger, tone-info, gray, red, yellow, green, blue, indigo, purple, pink, solid-green, solid-cyan, solid-yellow, solid-indigo, outline-green, outline-cyan]
    shape: { type: string, default: default, values: [default, flat, circle] }
    size: { type: string, default: sm, values: [xs, sm, base, md, lg] }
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
  slots: [icon, left, default, right]
  events: [click]
states: [idle, hover, focus-visible, disabled, loading]
keyboard:
  - { keys: [Enter, Space], action: activate the button }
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
footprint: { width: fluid, height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-button
  props: { type: variant, size: size, loading: loading, disabled: disabled, danger: danger, ghost: ghost, block: block, shape: shape, htmlType: nativeType, icon: icon, href: href, title: title, target: target, rel: rel, form: form, name: name }
  slots: { icon: icon }
  values:
    # ant-design renders a type it does not know as its default button: so does the codemod ('*').
    type: { primary: primary, default: default, dashed: dashed, link: link, text: text, '*': default }
    size: { small: xs, middle: base, large: lg }
    shape: { round: default }
  adds: { size: base }
  unsupported: [autofocus, download]
---

# Button

## Variants

- `default` and `neutral`: surface fill with a strong inset ring. The standard secondary action.
- `primary`: brand fill. One per view.
- `ghost`, `muted`, `secondary`: transparent until hovered.
- `success`, `warning`, `danger`, `info` (also `tone-*`): soft status fill with ink text.
- `gray`, `red`, `yellow`, `green`, `blue`, `indigo`, `purple`, `pink`: raw palette colours, kept for existing call sites.
- `link`: text in the brand colour, no fill. `text`: the full text colour, no edge, a soft fill on hover.
  `dashed`: a neutral button with a dashed edge.
- An unknown variant renders as `gray`.

`danger` turns a `primary`, `default`, `dashed`, `ghost`, `text` or `link` button red in its own style: filled,
outlined or text. `ghost` removes the fill of a `primary`, `default` or `dashed` button and keeps the edge and text, for a
coloured background. Other variants ignore both.

## Icon

The `icon` slot, or the `icon` prop with a VNode or a component (`:icon="h(SaveOutlined)"`), sits before the
label. While `loading`, the spinner takes its place.

## Replacing ant-design-vue

`a-button`: `type` becomes `variant`, with the same names; a type ant-design does not know becomes `default`, as
ant-design renders it. `htmlType` becomes `native-type`. Sizes: `small`
becomes `xs` (24px), `large` becomes `lg`, and a button without a size gets `size="base"` (32px, ant-design's
middle), because the default of `i-button` is `sm`.

## Rendered element

| Condition | Element |
|---|---|
| no `to`, `as="button"` | `<button type="nativeType">` |
| `as="a"` | `<a href>` |
| `to` set, or `as="router-link"`, with the plugin option `router: true` and vue-router installed in the app | `RouterLink` |
| `to` set, or `as="router-link"`, otherwise | `<a>`; `href` is `to` when `to` is a string |

The package never imports vue-router. It uses the `RouterLink` component the application registered.

## Disabled and loading

`loading` implies disabled. A disabled button sets `aria-disabled="true"`, ignores pointer events, and emits no
`click`. A native button also gets `disabled`; a link gets `tabindex="-1"`. While loading, the button sets
`aria-busy="true"` and a spinner replaces the `icon` slot.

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
