---
id: form-item
status: beta
summary: One field of an i-form - the label, the control, its validation message and an extra line.
anatomy: [root, row, label-col, label, required, control, control-input, help, extra]
api:
  props:
    name: { type: string | number | array }
    label: { type: string }
    rules: { type: object | array }
    required: { type: boolean }
    help: { type: string }
    extra: { type: string }
    validateStatus: { type: string, values: [error, warning, success, validating] }
    labelCol: { type: object }
    wrapperCol: { type: object }
    colon: { type: boolean }
    labelSpacing: { type: string, values: [default, tight, none] }
    htmlFor: { type: string }
    noStyle: { type: boolean, default: false }
    validateFirst: { type: boolean, default: false }
    validateTrigger: { type: string | array }
  slots: [default, label, help, extra]
  events: []
states: [error, warning, success, validating]
keyboard:
  - { keys: [Click], action: 'clicking the label focuses the control' }
aria:
  role: group
  attributes: [for, aria-live, aria-invalid, aria-required, aria-labelledby, aria-describedby]
motion: []
footprint: { width: fluid, height: '62px vertical (22px label, 8px gap, 32px control), 32px horizontal; 24px bottom margin, which the message takes when there is one' }
strings: {}
depends_on: [form]
gate: [light, dark, 375px, axe, no-console-errors]
---

# Form item

Inside an `i-form`. The item reads its value at `name` in the form's model, takes the rules for that name from
the form unless it has its own `rules`, and gives the control inside an id (`form_item_<name>`, or
`<form name>_<name>`) that its label points at.

When two forms on a page have a field of the same name and neither form has a `name`, the first item keeps the plain id
and a later one gets a suffix of its own, so a label never points into the other form. Give each form a `name` when a
page or a test selects a field by its id.

```vue
<i-form-item label="Email" name="email" :rules="[{ required: true }, { type: 'email', message: 'Not an email' }]" extra="We never share it.">
  <i-input v-model="form.email" />
</i-form-item>
```

Element inputs inside report changes and blur to the item, which runs its `change` and `blur` rules, and show the
item's status (red edge for `error`, `aria-invalid`). A switch, a slider, a rate, a chip group and an upload report too: a change
when the value changes, a blur when the focus leaves the whole control. A switch does not report the value it normalises on mount.

In React there is no form component: the hook [`useIspaForm`](form.md#react) checks the values with the same rules and gives the item its
label, star and message. A page that checks its values itself gives the message as `error`.

## Name and message of the control

- The label and the message each have an id. While a message shows, the control points at it with `aria-describedby`, after the
  page's own `aria-describedby` and the control's own help line. The `extra` line is described the same way.
- In Vue and React a required item sets `aria-required="true"` on the control, where the role of the control allows it. A
  radio group and a segmented control (`radiogroup`) carry it on their root. A checkbox group and a chip group carry it
  nowhere: ARIA does not allow `aria-required` on `group`, and on a box it would say that this box must be ticked. So
  assistive technology is not told that such a group is required (the star is hidden from it); a page that has to say it
  writes it in the words of the group's name.
- In Blade, Svelte and Astro the item only draws the star: the control takes `required` from the page.
- A text control takes its name from the label's `for`. A control that a `<label>` cannot name takes the label with
  `aria-labelledby`: radio group, checkbox group, slider, rate, a checkbox with an empty slot, a switch without a `title`, the drop
  zone of an upload (the label, then the words in the zone) and the root of an upload with a button (`role="group"`). An
  `aria-label` or `aria-labelledby` of the page wins. A chip group is always named by its own legend.
- Outside an `i-form`, a Vue item ties its label to its control too. One element control inside gets a generated id, also in a
  component of the page, or keeps the `id` it has; the label points at it. Several controls are a group named by the label
  (`role="group"`), and each needs a name of its own (`aria-label`); the label points at none of them. The server writes the link
  when the slot itself shows one control; behind a component of the page it comes when the page has started. A native `<input>`
  needs its own `id` and `htmlFor`.
- A click on the label focuses the control, also when it is a button.
- `aria-invalid` is on the control itself: a radio group on its root, a checkbox group and chips with `multiple` on each box.
- In Blade an item cannot tell a rendered control its label. When the slot has no field with an id, the label is a `<span>` and the
  control column is `role="group"` with `aria-labelledby`; a click on that label does nothing. A switch without a name of its own
  gets a real `<label for>`. The root carries `data-field` with the dot name for the error summary.

## Validation

Without a `validateTrigger`, the rules run on blur, so no error shows at the first letter; once the item has shown a
message they also run on change. A changed error text is said once through a polite live region.

In Vue a message never moves a button away from under the pointer. Leaving a field is part of the press on the next thing, so a message that came at once would
push the button under the form down before the release, and the click would be lost. The rules run at the blur; what the item and the error summary draw changes when the
press is over, after its click. Nothing is done for a press that ends somewhere else, and the message then comes too. When nothing is pressed, as with the
keyboard or a check that answers later, it comes at once. `errors`, `validate()` and a submit do not wait. In the other adapters the page sets the message:
one that sets it on blur has to leave room for it, or set it on `change`.

## Options

- `required` shows the star; with a `name` and no required rule it adds one.
- `help` replaces the messages; `validateStatus` replaces the status the rules give.
- `noStyle` renders only the control: no label, no message, no margin. Its rules still run.
- `labelCol` and `wrapperCol` (`{ span, offset }` out of 24) apply in the horizontal layout; the form's are the
  default.

## Layout

The look: 14px label with a red `*` before it, a colon after it in the
horizontal and inline layouts; the control row is at least 32px; the message is 12px/16px in a 24px line that
takes the place of the item's 24px bottom margin, so fields below do not move; the extra line is 12px grey. A
horizontal item stacks below 640px.
