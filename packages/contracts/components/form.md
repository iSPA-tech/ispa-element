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
    submitTimeout: { type: number }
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
  ispa.form.email: ${label} is not a valid email
  ispa.form.url: ${label} is not a valid url
  ispa.form.number: ${label} is not a number
  ispa.form.integer: ${label} is not an integer
  ispa.form.date: ${label} is not a date
  ispa.form.whitespace: ${label} cannot be empty
  ispa.form.enum: ${label} must be one of ${values}
  ispa.form.pattern: ${label} value ${value} does not match pattern ${pattern}
  ispa.form.string-len: ${label} must be exactly ${len} characters
  ispa.form.string-min: ${label} must be at least ${min} characters
  ispa.form.string-max: ${label} cannot be longer than ${max} characters
  ispa.form.string-range: ${label} must be between ${min} and ${max} characters
  ispa.form.number-len: ${label} must equal ${len}
  ispa.form.number-min: ${label} cannot be less than ${min}
  ispa.form.number-max: ${label} cannot be greater than ${max}
  ispa.form.number-range: ${label} must be between ${min} and ${max}
  ispa.form.array-len: ${label} must be exactly ${len} in length
  ispa.form.array-min: ${label} cannot be less than ${min} in length
  ispa.form.array-max: ${label} cannot be greater than ${max} in length
  ispa.form.array-range: ${label} must be between ${min} and ${max} in length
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
or `finishFailed(info)` and moves the focus to the first field in error. The focus goes to the control with the field's id, else
to the first text field, box or slider of the item, else to its first button: a switch and the button of an upload take the focus
as an input does.

In Vue a submit is answered once, when the newest check of every field has answered. It emits nothing when a newer submit,
`resetFields()` or the removal of the form ended it first.

What overlaps a submit that waits:

- A `validate()` of every field replaces the checks of the submit. A `validate(names)` replaces those of its fields, and when
  any value of the submit has changed since it was checked, the submit checks every field again, also those that did not change: a rule
  can read another field (a password and its confirmation). The caller hears only of the fields it named. A blur or a change replaces
  nothing.
- A newer submit replaces the one that waits. `resetFields()`, also for some fields or in the `submit` handler, and removing the form
  end it. A submit that was replaced or ended emits nothing, and no field stays in the validating state. A `validate()` of the page
  that still runs then answers its caller as usual, but the fields may not show what it finds.
- `finish` and `finishFailed` carry the values that were checked, not what the model holds when the answer comes, so save those. Lists,
  plain objects and dates are copied; a `File`, a `Map` or an instance of a class is handed over as it is, with what was changed in it meanwhile.

A rule must always answer, and a page should not call `validate()` in a loop: the submit waits for both. In Vue `submitTimeout` limits the
wait, in milliseconds from the submit, whatever is validated meanwhile; without it there is no limit. When the time is up,
`finishFailed` comes with `reason: 'timeout'`, and `errorFields` lists what was refused so far, which can be nothing. Any other
`finishFailed` has no `reason`. A submit has `outOfDate: true` in one case only: a rule that validates a field and also writes a new
value, to its own or to another one, each time would go on for ever, so the form gives up. It does after about 100 such checks in a row, or
1000 when the new values are in the fields that `validate(names)` names, which a page that validates on every key does too.

## Error summary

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
at the id of its control, focuses the heading on load, and does the same showing and focusing on a click. The control is the
visible field of that name, else the focusable part of the element with `data-field="<field name>"`: a form item writes it on its root
(a switch, an upload), a select with a search box on its input.

## Rules

Rules follow async-validator: `required`, `message`, `type`, `min`, `max`, `len`, `pattern`,
`whitespace`, `enum`, `transform`, `validator(rule, value, callback)`, `warningOnly`
and `trigger` (`change` or `blur`). A rule without `trigger` runs on the form's `validateTrigger`; by default
on blur, and also on change once the item shows a message. `${label}` in a message is the item's label. A required rule without a message says
`ispa.form.required` ("Please enter ${label}").

A `validator` answers in one of three ways: it calls the callback (with nothing, a string or an Error), it returns a promise (the
reason of a rejection is the message), or it returns at once: `true` passes; `false`, an Error or a list of errors fails. `false`
without a `message` says `ispa.form.invalid`. A validator that returns nothing must call the callback, or the validation never ends.

In Vue a validator gets the value in the model. For a submit, and for a `validate()` while one waits, it gets a copy of a list, a plain object
or a date: what it changes in it reaches `finish` and not the model, and it is not the same object as the one in the model.

The other built-in rules name the field by the label of its item too ("Phone must be at least 3 characters"), or by its `name`
without a label. Their texts are the `ispa.form.*` strings above, one for each rule (`string-min`, `number-range`, `email`), so a
page translates them as any other string; `${label}`, `${min}`, `${max}`, `${len}`, `${values}`, `${value}` and `${pattern}` are filled in.
Outside a form item, `validateValue` of the core takes the texts in `messages` and says "field" when it gets no label.

`labelSpacing` sets the space under the labels of the vertical layout: `default` 8px, `tight`
4px (the admin's `.cms-form`), `none`. An item's own `labelSpacing` wins.

`disabled` disables every native control inside through a `<fieldset>` with `display: contents`; a field with its own
box also takes the disabled look. A slider, a rate and the drop zone
of an upload are not native controls: they read the state from the form.

`Form.useForm(model, rules)` is exported for pages that keep a state object outside a form: `resetFields()` puts
back the values the object had when it was called.
