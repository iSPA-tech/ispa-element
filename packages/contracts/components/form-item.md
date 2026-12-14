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
  attributes: [for, role=alert, aria-invalid]
motion: []
footprint: { width: fluid, height: '60px vertical (24px label, 8px gap, 32px control), 32px horizontal; 24px bottom margin, which the message takes when there is one' }
strings: {}
depends_on: [form]
gate: [light, dark, 375px, axe, no-console-errors]
replaces:
  antd: a-form-item
  props: { name: name, label: label, rules: rules, required: required, help: help, extra: extra, validateStatus: validateStatus, labelCol: labelCol, wrapperCol: wrapperCol, colon: colon, htmlFor: htmlFor, noStyle: noStyle, validateFirst: validateFirst, validateTrigger: validateTrigger }
  slots: { label: label, help: help, extra: extra }
  # A native change of a control inside bubbles to the item's root, as on ant-design's form item.
  events: { change: change }
  # A form item has no size in ant-design (the attribute only lands on its root) and no v-model.
  unsupported: [size, v-model, for, hasFeedback, tooltip, labelAlign, autoLink, messageVariables, hidden, prop]
---

# Form item

Inside an `i-form`. The item reads its value at `name` in the form's model, takes the rules for that name from
the form unless it has its own `rules`, and gives the control inside an id (`form_item_<name>`, or
`<form name>_<name>`) that its label points at.

```vue
<i-form-item label="Email" name="email" :rules="[{ required: true }, { type: 'email', message: 'Not an email' }]" extra="We never share it.">
  <i-input v-model="form.email" />
</i-form-item>
```

Element inputs inside report changes and blur to the item, which runs its `change` and `blur` rules, and show the
item's status (red edge for `error`, `aria-invalid`). A control of another library can be linked with the plugin
option `provideFormItem`.

- `required` shows the star; with a `name` and no required rule it adds one.
- `help` replaces the messages; `validateStatus` replaces the status the rules give.
- `noStyle` renders only the control: no label, no message, no margin. Its rules still run.
- `labelCol` and `wrapperCol` (`{ span, offset }` out of 24) apply in the horizontal layout; the form's are the
  default.

## Layout

Matches ant-design-vue 4.2.6 in the admin: 14px label with a red `*` before it, a colon after it in the
horizontal and inline layouts; the control row is at least 32px; the message is 12px/16px in a 24px line that
takes the place of the item's 24px bottom margin, so fields below do not move; the extra line is 14px grey.
