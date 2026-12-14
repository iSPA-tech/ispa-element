---
id: form
status: beta
summary: A form that validates its i-form-item fields against rules, with ant-design's layouts and methods.
anatomy: [root]
api:
  props:
    model: { type: object }
    rules: { type: object }
    layout: { type: string, default: horizontal, values: [horizontal, vertical, inline] }
    labelCol: { type: object }
    wrapperCol: { type: object }
    labelAlign: { type: string, default: right, values: [right, left] }
    colon: { type: boolean, default: true }
    labelSpacing: { type: string, default: default, values: [default, tight, none] }
    disabled: { type: boolean, default: false }
    validateTrigger: { type: string | array }
    name: { type: string }
  slots: [default]
  events: [submit, finish, finishFailed]
states: [disabled]
keyboard:
  - { keys: [Enter], action: 'in a text field, submits the form (native form submit)' }
  - { keys: [Enter], action: 'a failed submit moves the focus to the first field in error' }
aria:
  role: form
  attributes: [aria-invalid]
motion: []
footprint: { width: fluid, height: 'the items; inline puts them in a wrapping row' }
strings:
  ispa.form.required: Please enter ${label}
  ispa.form.invalid: ${label} is not valid
depends_on: [form-item]
gate: [light, dark, 375px, keyboard, axe, no-console-errors]
replaces:
  antd: a-form
  props: { model: model, rules: rules, layout: layout, labelCol: labelCol, wrapperCol: wrapperCol, labelAlign: labelAlign, colon: colon, disabled: disabled, validateTrigger: validateTrigger, name: name }
  # Native events of the <form> pass through to the root, as on ant-design's form.
  events: { finish: finish, finishFailed: finishFailed, submit: submit, change: change, input: input, pointerdown: pointerdown }
  unsupported: [noStyle, labelPosition, scrollToFirstError, validateMessages, requiredMark, hideRequiredMark, size, labelWrap, validateOnRuleChange, validate]
also_replaces:
  - antd: Form.useForm
---

# Form

```vue
<i-form ref="formRef" :model="form" :rules="rules" layout="vertical" @finish="save">
  <i-form-item label="Title" name="title"><i-input v-model="form.title" /></i-form-item>
  <i-form-item label="City" :name="['address', 'city']" :rules="[{ required: true }]"><i-input v-model="form.address.city" /></i-form-item>
  <i-button native-type="submit" variant="primary">Save</i-button>
</i-form>
```

## Methods

Through a template ref, as in ant-design-vue 4.2.6:

- `validate(names?)` and `validateFields(names?)` run the rules of the named fields, or of every field. They resolve
  with the values of those fields (`{ title, address: { city } }`) and reject with
  `{ values, errorFields: [{ name, errors, warnings }], outOfDate }`. `outOfDate` is true when a newer validation
  started before this one ended.
- `resetFields(names?)` puts back the value each field had when it mounted and clears its message.
- `clearValidate(names?)` clears the messages.
- `scrollToField(name)` scrolls the field into view.
- `getFieldsValue(names?)`.

A name is a string or a path (`['address', 'city']`); a list of names is an array of them.

## Submit

The form handles its native `submit`: it emits `submit(event)`, validates every field, then emits `finish(values)`
or `finishFailed(info)` and moves the focus to the first field in error.

## Rules

Rules are ant-design's (async-validator's): `required`, `message`, `type`, `min`, `max`, `len`, `pattern`,
`whitespace`, `enum`, `transform`, `validator(rule, value, callback)` that may return a promise, `warningOnly`
and `trigger` (`change` or `blur`). A rule without `trigger` runs on the form's `validateTrigger`, `change` by
default. `${label}` in a message is the item's label. A required rule without a message says
`ispa.form.required` ("Please enter ${label}").

`labelSpacing` sets the space under the labels of the vertical layout: `default` 8px (ant-design), `tight`
4px (the admin's `.cms-form`), `none`. An item's own `labelSpacing` wins.

`disabled` disables every native control inside through a `<fieldset>` with `display: contents`.

`Form.useForm(model, rules)` is exported for pages that keep a state object outside a form: `resetFields()` puts
back the values the object had when it was called.
