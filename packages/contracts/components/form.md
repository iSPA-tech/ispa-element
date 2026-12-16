---
id: form
status: beta
summary: A form that validates its i-form-item fields against rules, with horizontal, vertical and inline layouts and validation methods.
anatomy: [root, summary]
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
    errorSummary: { type: boolean, default: false }
  slots: [default]
  events: [submit, finish, finishFailed]
states: [disabled]
keyboard:
  - { keys: [Enter], action: 'in a text field, submits the form (native form submit)' }
  - { keys: [Enter], action: 'a failed submit moves the focus to the first field in error, or to the error summary heading when errorSummary is on' }
  - { keys: [Enter], action: 'a link of the error summary moves the focus to its field, after opening the section or tab that holds it' }
aria:
  role: form
  attributes: [aria-invalid, aria-labelledby]
motion: []
footprint: { width: fluid, height: 'the items; inline puts them in a wrapping row' }
strings:
  ispa.form.required: Please enter ${label}
  ispa.form.invalid: ${label} is not valid
  ispa.form.error-summary: Please fix these fields
depends_on: [form-item]
gate: [light, dark, 375px, keyboard, axe, no-console-errors]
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

Through a template ref:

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

## Error summary

Inspired by Lucian UX/UI Prompt #244 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#244

With `errorSummary`, a failed submit puts a box at the top of the form. Its heading (`ispa.form.error-summary`,
`tabindex="-1"`) takes the focus, so a screen reader reads it first. Under it each field in error is a link: the label
of its item, then the first message. A link focuses the control of its field. It also shows the field first: the control
raises a bubbling `ispa:reveal` event, a closed `collapse` panel and an inactive tab (`tabs`, in Vue and Alpine) that hold
it open or choose themselves when they hear it, and any other container can listen for it. A field must be in the page
to be listed, so a panel that holds a form item needs `forceRender`, and a tab needs to have been shown once.
A control without an id gets `<form name, or ispa-form>-<path of the field>` when its link is used.

The box follows the fields while they are fixed and is gone when none is left or the form is submitted well.
Without the option the focus goes to the first field in error, as before.

In Blade, `errorSummary` builds the box on the server from the Laravel `$errors` bag: a link to `#<field name>` for each
field of a form item inside the form that has a message, in the order of the items. `ispaFormSummary` points each link
at the id of its control, focuses the heading on load, and does the same showing and focusing on a click.

## Rules

Rules follow async-validator: `required`, `message`, `type`, `min`, `max`, `len`, `pattern`,
`whitespace`, `enum`, `transform`, `validator(rule, value, callback)` that may return a promise, `warningOnly`
and `trigger` (`change` or `blur`). A rule without `trigger` runs on the form's `validateTrigger`, `change` by
default. `${label}` in a message is the item's label. A required rule without a message says
`ispa.form.required` ("Please enter ${label}").

`labelSpacing` sets the space under the labels of the vertical layout: `default` 8px, `tight`
4px (the admin's `.cms-form`), `none`. An item's own `labelSpacing` wins.

`disabled` disables every native control inside through a `<fieldset>` with `display: contents`.

`Form.useForm(model, rules)` is exported for pages that keep a state object outside a form: `resetFields()` puts
back the values the object had when it was called.
