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
  started before this one ended. In Vue it is also true when one of the fields was reset, or the form removed, before the rules
  answered, and when the form stopped a cycle (see Submit); the call is then answered at once. Code after `await validate()` does not run then, so catch the rejection, and show no "check the form"
  message for one with `outOfDate: true`.
  Known limit in Vue: a call resolves with the values that the model holds when it resolves. A value that was typed or written during the
  check is among them and was not checked. `finish` has no such values, so save those of `finish`.
  In Vue a date or time picker with [text that it did not accept](date-picker.md#text-that-is-not-accepted) makes it reject, because the model still holds the old value. A picker in an item without a
  name, or in none, is asked by a call without `names` only, and its entry in `errorFields` has the name `[]`. A picker that `v-if` took away is not asked: call `validate()` before a wizard changes the step.
  In Vue a call reads the text of a date or time field first, also of the one that has the focus. It leaves the text of a number or colour field that has the focus as it is typed, and a tag that is typed in a select, because the next key follows. When that text stands for another value than the one in the model (a number out of its limits, a text that is no number, a tag that was not entered), the call rejects with an entry for the field in `errorFields` and `outOfDate: false`, so a page that saves after `await validate()` cannot save the value before. The field itself shows no error, because a page can call this at each key: show the message of the entry, or let a save button submit the form, which reads the text first.
- `resetFields(names?)` puts back the value each field had when it mounted and clears its message.
- `clearValidate(names?)` clears the messages, in Vue also those of `setFieldErrors`.
- `scrollToField(name)` scrolls the field into view.
- `getFieldsValue(names?)`.
- `setFieldErrors(errors, values?)` and `getFieldErrors(names?)`, in Vue only: see Errors from a server.

A name is a string or a path (`['address', 'city']`); a list of names is an array of them.

## Submit

The form handles its native `submit`: it emits `submit(event)`, validates every field, then emits `finish(values)`
or `finishFailed(info)` and moves the focus to the first field in error, in Vue the first in the order of the page that can take it. When
all of them are in a closed `collapse` panel or an inactive tab, the first one is shown, in the way of the links of the error summary, and gets the focus. The panel or
tab raises its own change event for that, as if the person had opened it. When the page refuses that change, the form goes on with the next field in
error; when the page opens the panel later, it moves the focus itself. The focus goes to the control with the field's id, else
to the first text field, box or slider of the item, else to its first button: a switch and the button of an upload take the focus
as an input does.

In Vue a submit is answered once, when the newest check of every field has answered. It emits nothing when a newer submit,
`resetFields()` or the removal of the form ended it first.

What overlaps a submit that waits:

- A `validate()` of every field replaces the checks of the submit. A `validate(names)` replaces those of its fields; when one of them has a
  new value, the submit checks every field again. The caller hears only of the fields it named. A blur or a change replaces nothing.
- A newer submit replaces the one that waits. `resetFields()`, also for some fields or in the `submit` handler, and removing the form
  end it. A submit that was replaced or ended emits nothing, and no field stays in the validating state. A page that sets a loading state in `submit` and
  clears it in `finish` and `finishFailed` must therefore clear it itself when it resets the form. A `validate()` of the page
  that still runs when a newer submit replaces the older one answers its caller as usual, but the fields may not show what it finds.

`finish` and a `finishFailed` with refused fields carry values that all rules judged together. A round notes the values of all fields of the form
and starts their rules. When all have answered and a value differed from the noted one at any time in between, a rule may have read it beside
older ones, so the form emits nothing yet and starts a new round with the values of now. That is so also when the value is back, and whoever
wrote it: the person who types on, the page, an async `submit` handler, a rule that writes another field, or a rule that corrects its own
(`model.name = value.trim()`). What a consumer notices:

- Every rule of the form can run twice or more in one submit, also one that asks a server, and the event comes after the last round.
- A new round takes the fields that the form has then. A field that appeared during a submit, that has another name, or that became
  required causes a new round too. A field that is gone is left out: the submit does not wait for its rules, and what they refused does not count.
  `finish` has every field of the form and no other.
- The first two extra rounds start at once. From the third on the form first waits until the values rest: for 300 ms, or for as long as the rules
  took (10 seconds at most), and longer when that was not enough. So a person who types on after the submit, also with pauses, causes a few rounds
  and not one for each key. A value that changes while the form waits was not written by a rule, and the rounds that it causes do not count towards the limit.
- A submit always ends when its rules answer. It repeats its rules in 10 more rounds at most, not counting those of typing, and waits 60 seconds in all for the values
  to rest; the time that the rules take comes on top. Then it gives up and emits `finishFailed` with `outOfDate: true`. So a rule may write a value when it differs from the one there, but not a new value each
  time (a counter, the time), nor change a field for the time of its check in every round (`status = 'checking'`): keep such a state out of the fields.
- **The page must handle `outOfDate: true` in `finishFailed`.** It says that the form gave up, not that a rule refused the values. `errorFields` is `[]`, or has what rules
  had refused by then. With `[]` the form shows no message, the error summary stays empty and the focus does not move, so without the page the person sees nothing. End the loading state and say, for example, "The form was changing while it was checked. Please save again."
- When a value cannot be read or compared, because a getter or a `format()` in it throws, or a getter makes new objects without end, the submit ends in the same way, and the console names the error.
- Keep the progress of an upload out of the fields too: a submit waits until the values of its fields rest. What is only in the model is not followed.

What counts as a change:

- Text, numbers, lists, plain objects, dates, a `Map`, a `Set` and objects without a prototype are compared by their content, to the full depth.
- A value of a date library (an object with `isSame()` and with a time or a `format()`, as of `dayjs` and `moment`) is compared by its time and by what `format()` gives.
  An object with an `isSame()` whose `format()` throws without an argument cannot be compared, so a form with one in a field cannot be submitted.
- An instance of another class is compared by its class and its own fields, private `#fields` excepted, when the model is reactive. Two instances
  without fields are different.
- An instance that Vue does not make reactive (a `File`, one marked with `markRaw`, any instance in a model that is not reactive) is the same as long as
  it is the same object. What is changed inside it is not seen, and it is handed over as it is.
- A value that is changed and put back before other code can run is no change.
- A part of a value that is another one at each read (a getter that gives `Math.random()`) is no change. The parts beside it are compared.

What the form cannot see:

- A value that a rule reads but that is no field of the form, such as `model.limit` without a form item. When it changes during a submit, the rule does
  not run again. Give it a form item, with `noStyle` if it has no control, or validate again.
- In a model that is not reactive, and for a date that is changed in place (`date.setTime()`), a value that is back when all rules have answered.
- A value that one piece of code changes and another one puts back, when both, and a rule that reads it between them, wait for the same promise object (for
  example one cached request): they go on directly after each other. For the form this is the same as a value that one piece of code changes and puts back at once.
  Rules that each have their own `await` are told apart, up to ten in a row after the rule started.
- Rules that change during a submit. Only a field that becomes required, or no longer is, or that gets its first rules or loses all, causes a new round. When
  a `min` or a `validator` changes, the submit answers with what the rules said that ran.
- What a getter gives when it is another value at each read, also when a rule reads it.

A rule must always answer, and a page should not call `validate()` in a loop: the submit waits for both, without a time limit. A rule may
validate another field, any number of fields may validate the same one, and one rule may validate a field for each row of a list. Only a validation that comes back to a field because of that field,
again and again, has no end. All that one submit or one `validate()` causes until no check waits any more is one cycle, and the form stops a cycle:

- after a field was validated 1000 times while no value changed, or 100 times when the calls follow from each other or name many fields (at least 20 times).
  For each field that a call leaves out, up to ten more are allowed, because those fields can make it without coming back;
- after 100 calls that rules make inside each other at once and that come back;
- after 1000 calls of `validate()` in all, or more in the same way when they name few fields of a large form; fewer when a call names more than 50 fields
  (100 calls from 500 fields on), which is also the limit for calls that bring a new value to a submit that waits; and after 1000 submits or resets while older checks wait.

The submit then emits `finishFailed` with `outOfDate: true`, which a submit has only for a stopped cycle, for the limits of the rounds and for a value that cannot be read (see above); every `validate()` that waits rejects with
`outOfDate: true`, and no field stays in the validating state. Until the checks of that cycle have answered, the form is submitted again or the fields that wait are reset, more calls are
refused in the same way. So a check that never answers can, after about 1000 other calls (fewer when they name many fields), have the next ones refused. A development build names the fields in the console.

### What the form does not do

The form manages the validation and the submit until its answer. The request after `finish` belongs to the page: it sends it, shows that it
is loading, blocks another submit until the result is known, and tries again. The form does not know of that request and accepts the next
submit at any time. Whether a request that arrives twice is carried out once is for the server to ensure (idempotency).

## Errors from a server

In Vue, `setFieldErrors(errors, values?)` puts errors that no rule found at their fields. The form knows nothing of requests: the page sends the
values and hands over what the answer says. With a Laravel 422:

```vue
<script setup lang="ts">
const formRef = ref<InstanceType<typeof IForm>>()
const notice = ref('')

async function save(values: Record<string, unknown>) {
  notice.value = ''
  const answer = await fetch('/books', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(values) })
  if (answer.ok) return
  if (answer.status !== 422) return void (notice.value = 'The book was not saved. Please try again.')
  // { message: '…', errors: { title: ['Already taken'], 'address.city': ['Unknown city'], 'rows.0.price': ['Too low'] } }
  const { errors } = await answer.json()
  // A form in a dialog that was closed can be gone.
  const result = formRef.value?.setFieldErrors(errors, values)
  // What no field shows must be told in another way, or the person sees nothing.
  const elsewhere = Object.values(result?.unknown ?? {}).flat()
  const late = !result || Object.keys(result.stale).length > 0
  notice.value = [...elsewhere, late ? 'The form changed while it was saved, and it was not saved. Please save again.' : ''].join(' ').trim()
}
</script>
```

- `errors` has a message or a list of messages for each name. A nested name is written with dots, as a key of `rules`. The call replaces what an earlier one
  gave to the same fields and leaves the other fields. An empty list clears a field; so does `clearValidate(names?)`, which clears all without names.
  `null` or `undefined` (an answer without `errors`) shows nothing; a development build warns.
- **Pass as `values` the object that `finish` gave**, itself and not a copy (`{ ...values }`). The form then knows which submit is answered. Without `values` every error is
  taken as one about the values of now, so do that only when nothing can change while the request runs.
- The object that `validate()` gives is no object of `finish`: with it, as with a copy, **all errors come back in `stale`**, at each attempt. An OK button outside the form should submit the form
  (`formRef.value.$el.requestSubmit()`) and the page save in `finish`. A page that saves after `await validate()` all the same calls `clearValidate()` before its request, gives the errors without `values`, and
  blocks the form until the answer is there.
- The result has what is not shown, with the messages. **Show both parts.** `unknown`: errors whose name no field of the form has, or, with `values`, had at the submit; a development build names them in the console too. `stale`: errors that came too late (see below).
  An error of an entry of one field (`tags.1` for a select of several values with the name `tags`) is in `unknown` too, so give it to the field: `{ tags: … }`.
- The error is shown and announced like that of a rule, with `aria-invalid` and `aria-describedby`, and it is in the error summary. The values stay. An item with `help` shows its own text instead, and one with `noStyle` has no place for a
  message, as with the errors of rules; the error summary and `getFieldErrors` have it.
- The focus goes to the first of these fields, in the order of the page, that can take it, or to the heading of the error summary. When the form is `disabled` it waits until the page enables the form.
  It stays where it is when the person has gone to something outside the form, has edited a field since the submit, or is in a field that came after it.
- No rule and no submit looks at it: `validate()` resolves although it stands, and the next submit is sent also with the same value.
- While a picker of the field holds text that it did not accept, the message is not shown: it was about the value before.
- When a rule refuses the same field, its message is shown instead, because a server often repeats what the rules say. The other is shown again when the rule passes and the value is the same.

When an error goes. It is about one value of one field:

- when that value changes, whoever changes it (an old value that is put back does not bring it back), and when the field is reset, cleared or removed;
- when a later submit passes the rules, before `finish`. A submit that a rule refuses asks no server, so the errors of the other fields stay;
- when its item gets another `name`, such as another language of a text. Only the index of a row can change;
- in a list, with its row. When the rows have a `:key` of their own, such as an id, it follows a row that moves. With the index as `:key` it goes when another row comes to its place, also one with the same value, when
  the rows are objects;
- when the field shows another record: the `id` of the model, or of a row or another object on the way to the field, is another one, or the page gives the form another `model` object that holds other values. When the model has an `id`
  that stays, a new object is the same record. Without an `id`, a page that makes a new model object at each edit loses all these errors at an edit of any field.

When an answer is too late. With `values`, these errors come back in `stale` and are not shown:

- those of a field that was edited, removed or renamed since, or whose row or record is another one by the rules above. The others are shown, also at a row that has moved;
- all of them when the form was submitted again, also when a rule refused that submit, or reset as a whole, or when the `values` are those of another form, such as one in a dialog that was closed and opened again.
  `clearValidate()` clears what is shown and does not refuse an answer that still comes.

**An edit dialog that keeps its form** (`i-modal` does so without `destroyOnClose`) shows one record after the other in the same model. The answer to the first one can come while the second is open. Reset the form before you write
the next record; this refuses that answer, with or without an `id` in the data:

```ts
function edit(book: Book) {
  formRef.value?.resetFields() // Not after the next line: it would put back the first values.
  Object.assign(model, book)
  open.value = true
}
```

What the form cannot see:

- Without an `id` in the data, and without that reset: that the page wrote another record into the same `model` object. A field with the same value in both keeps its error, and takes a late one.
- Without an `id`, and with the index as `:key`: that a row was replaced by a new one with the same value at the same place, in a list of the same length. Give the rows a `:key` of their own. An `id` that is empty, `0` or shared by two rows counts as none.
- With the index as `:key`, in a list of plain values (`['a', 'a']`): that an equal value came to the place of the first.
- That the page wrote a value in a model that is not reactive. An edit in a control is seen.
- That an error depends on two fields ("the end is before the start"). It goes only with an edit of the field that shows it.
- A field that is not rendered yet. After adding a row, `await nextTick()` before giving errors for it.

When the `id` is itself a field of the form, an edit of it counts as another record: the errors of the other fields, or of the other fields of that row, go.

`getFieldErrors(names?)` gives what the fields show now, in the order of the page: `[{ name, errors, source }]`. `source` is `rule`, or `server` for an error of
`setFieldErrors`. In a `computed` it follows the fields, so a page can build a summary of its own. A field whose rules run at this moment has no error of a rule.

## Ways to submit

What each way asks before the form is sent. "Native" is `required`, `type`, `min` and the like; "picker" is a date or time picker that refused its text; "rules" are those of the Vue `IForm`;
"busy" is a submit button that is `loading`; "once" is `sendOnce` of Blade.

| Way | `submit` event | Native | Picker | Rules | Busy | Once | Button in the data |
|---|---|---|---|---|---|---|---|
| Click on a submit button, also one outside the form with `form="<id>"` | yes | asked | asked | asked | stopped | held | its `name` and `value` |
| Enter in a field | yes | asked | asked | asked | stopped, without an event | held | the first submit button of the form |
| `requestSubmit()` | yes | asked | asked | asked | stopped | held | none, or the button given to it |
| `novalidate` on the form | yes | **skipped** | asked | asked | stopped | held | as above |
| A button with `formnovalidate` | yes | **skipped** | **skipped** | asked | stopped | held | its `name` and `value` |
| `form.submit()` in a script | **no** | **skipped** | **skipped** | **skipped** | **not stopped** | **neither held nor counted** | none |

- `formnovalidate` and `form.submit()` are not the same. The first is a real submit that leaves the checks of the browser out, for "Save as draft": handlers run, and a form cannot be sent twice with it.
  The second goes past every listener, so nothing of this library or of the page can see it. Use `requestSubmit()` in a script.
- An upload that is not finished behaves as a refused picker: where that is skipped, the form is sent without the file.
- When a native check refuses, the browser raises no `submit` event, and neither does it for a picker without `novalidate`. With `novalidate`, and for a picker in a named item of the Vue `IForm`, the event comes and the submit is stopped after it. The rules of `IForm` run after the event and give `finishFailed`.
- **The server checks everything again**, whatever the page does: each field, also those that a draft may leave empty, and the right to do it. Where a duplicate does harm it refuses the second request itself
  (a unique index, or a key that is stored with the first request). A script, a second tab and a page without JavaScript pass by all of the above.

## Values that the browser puts in

A browser fills fields without a key press: a password manager, Back, and in Firefox a reload. For autofill it sends `input` and `change`, and every field takes the value. When it opens a page again it sends **no** event, so
the components look themselves, and what is shown, sent and held is one value:

- **The native control holds the value** (HTML, Astro, Svelte, Blade without `x-model`, React and Vue with only `defaultValue`): the restored value stays, and a count, a track or a chosen row is drawn for it.
- **The page holds the value** (`v-model`, `x-model`, `value` in React): the page's value is written back into the field. To keep what was typed, the page stores its own draft.
- A control that posts through a hidden input (switch, select, pickers and tree in Blade) starts with the value of the server again. So does a password: no browser puts it back.
- Only a control that the browser changed is touched, and only on a page that was opened again. A page that is opened in the ordinary way stays as it is: a value whose option, node or limit comes later, or is gone, stays in the model,
  and a field that the person is typing in while the scripts start is neither rewritten nor settled. A field that has the focus at that moment after Back keeps the text of the browser until the next key.
- No `input`, `change` or `submit` is raised for it, so a filter that submits on change does not submit after Back. An error that the server wrote beside a field stays until the next submit.
- A page from the back and forward cache comes back as it was left, with its values and messages.
- Vue and a React `value` do not read what stands in a field before their script has started: an early autofill in HTML of a server is lost. Give a login form in React `defaultValue`, and let the script draw it in Vue.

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

## React

React has a hook in place of the component. It holds the values, runs the rules, keeps the messages at their fields and sends once; it draws
nothing. The page writes a native `<form>` with its own items and controls, and hands requests to whatever library it uses. What the
sections above say about Vue is not true for it; this section is all there is.

```tsx
import { IButton, IFormItem, IInput, ISelect, useIspaForm } from '@ispa-tech/element-react'

function BookForm({ onSaved }: { onSaved: () => void }) {
  const [notice, setNotice] = useState('')
  const form = useIspaForm({
    initial: { title: '', shelf: null as number | null },
    fields: { title: { label: 'Title', rules: [{ required: true }] }, shelf: { label: 'Shelf' } },
    async onSubmit(values, { signal, setErrors }) {
      setNotice('')
      const answer = await fetch('/books', { method: 'POST', body: JSON.stringify(values), signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' } })
      if (answer.ok) return onSaved()
      if (answer.status !== 422) return setNotice('The book was not saved. Please try again.')
      const { unknown } = setErrors((await answer.json()).errors)
      setNotice(Object.values(unknown).flat().join(' '))
    },
  })
  return (
    <form {...form.props}>
      {notice && <p role="alert">{notice}</p>}
      <IFormItem {...form.item('title')}><IInput {...form.control('title')} /></IFormItem>
      <IFormItem {...form.item('shelf')}><ISelect {...form.control('shelf')} allowClear options={shelves} /></IFormItem>
      <IButton type="submit" variant="primary" loading={form.pending}>Save</IButton>
    </form>
  )
}
```

- `initial`: the first values. Later ones are not read; `reset(values)` puts new first values in, as when a dialog opens for another record.
- `fields`: `label` and `rules` by name. A name is typed: `'address.city'`, `'rows.0.price'`. A function gets the values that are checked, for rows
  and for a rule that compares two fields. `trigger` of a rule has no meaning here, and a `warningOnly` rule shows nothing.
- `check(values)`: gives the messages by name, for a page that has a function or a schema of its own. It runs beside the rules and may be async.
- `item(name)` goes on the `IFormItem` and `control(name)` on the control inside; `checked(name)` is for a single `ICheckbox`. A cleared select gives
  `null`. A `disabled` control is checked like any other.
- `set(name, value)` writes a value, or takes a function of the last one. Rows are added, removed and moved by writing the array: a message
  stays with its row as long as the object of the row is the same. Use a key of the row, not the index, as `key`.
- `values`, `pending`, `validate(names?)` (shows the messages, moves no focus, resolves with `true` when the values of now passed), `reset(values?)`.

What it does:

- The first submit shows the messages and moves the focus to the first field in error. From then on a field that shows a message is checked at each
  change. For a check when the field is left, call `validate([name])` in `onBlur`.
- `onSubmit` gets values that were checked as they are. What changes during an async check is checked again, ten times at most; after that `onFailed` gets
  `outOfDate: true` with no errors, and the page says so.
- While `onSubmit` runs, `pending` is true and another submit does nothing. A failed request is for the page to catch; the form is ready again in any case.
  Fields can be edited meanwhile. A dialog that closes after the answer loses such an edit, so disable them there if that matters.
- `setErrors` of a submission shows what the server refused. A message about a value that has changed since is `stale`. One without an `item` on the
  page is `unknown`: show it above the form. The message goes when its value changes.
- `reset()`, and removing the form, end a submit that runs: `signal` is aborted, `onSubmit` is not called any more, and no late answer is shown. A reset
  button of the form does nothing while it is pending.
- A field in a closed `ICollapse` panel is opened for the focus when the panel has `forceRender`; without it a panel that was never open has no field.

The hook does not keep drafts, does not warn about unsaved changes, and holds no state outside the component. TypeScript 5.4 or later is needed for the types.

## Blade

Three props that only the Blade form has. The guide `packages/blade/docs/forms.md` has a controller and a view.

- `sendOnce` (default `false`): the first submit is sent and the next ones are stopped until the page is replaced, by whatever way they come (a click, Enter,
  `requestSubmit()`, a button with `formnovalidate`); `form.submit()` raises no event and is neither stopped nor counted. Nothing is disabled, so the pressed button keeps its name and value. The validation of the
  browser and a submit that a listener prevents do not hold the form, and neither does a button with `formmethod="dialog"`. A page from the back and forward cache can send
  again, and so can one that the person did not leave after all when it asked (`beforeunload`). `1` and `0` are on and off. A larger number opens the form after that many milliseconds, for an answer that leaves the page in place; an answer in a frame of the page opens it when the frame has loaded,
  one in another tab after one second. A page that sends the form itself dispatches `ispa-send-wait` with its promise as `detail`: the form is held until that settles. `ispa-send-again` opens it at
  once. While it is held it has `data-sending`. It needs the Alpine plugin and is no replacement for a check on the server.
- `formKey`: tells forms with the same field names apart. A form that is not GET posts it as `_ispa_form`; after a refused request, sent back with its input, only the form with that key
  shows the errors, the summary and the old input. A form without a key then shows none of them. Without any key on the page everything is as before.
  A GET form ignores the key. The fields have to be rendered inside the tag of the form: those in the slot of another component that hands it on do not know the key.
- `errorBag`: the name of the error bag that the items and the summary read (default `default`). Alone it keeps errors apart, not old input.

A page that sends the form with a script puts the errors of a 422 answer at the form items with `$ispaErrors(errors, { sent })` of the Alpine plugin: names with dots, one message line with
`role="alert"` for each field, the focus on the first one. A message goes when its field changes, with the next call and with a reset. It gives back `{ unknown, stale }`: errors without a form
item, and errors about a value that differs from the one in `sent`, the `FormData` of the request. Outside Alpine it is `showFormErrors(form, errors, sent)`.

## Rules

Rules follow async-validator: `required`, `message`, `type`, `min`, `max`, `len`, `pattern`,
`whitespace`, `enum`, `transform`, `validator(rule, value, callback)`, `warningOnly`
and `trigger` (`change` or `blur`). A rule without `trigger` runs on the form's `validateTrigger`; by default
on blur, and also on change once the item shows a message. `${label}` in a message is the item's label. A required rule without a message says
`ispa.form.required` ("Please enter ${label}").

A `validator` answers in one of three ways: it calls the callback (with nothing, a string or an Error), it returns a promise (the
reason of a rejection is the message), or it returns at once: `true` passes; `false`, an Error or a list of errors fails. `false`
without a `message` says `ispa.form.invalid`. A validator that returns nothing must call the callback, or the validation never ends.

In Vue a validator gets the value in the model. For a submit, and for a `validate()` while one waits, each validator, also one inside `fields` or `defaultField`, gets its own copy of a list, a plain object
or a date. What it changes in the copy is lost: it reaches neither the model, nor the next rule, nor `finish`, which has the value of the model that all rules judged. To correct a
value, write it to the model (`model.name = value.trim()`). A `transform` gets a copy too and changes only what its own rule judges; inside `fields` and `defaultField`
also what the rules after it in the same list judge.
A `Map`, a `Set` and an instance of a class are not copied: a validator that changes one changes the model, which causes a new round, so it runs again on its own change.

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
