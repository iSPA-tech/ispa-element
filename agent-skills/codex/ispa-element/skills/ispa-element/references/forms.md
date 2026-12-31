# Forms

Check `lookup show form`, `show form-item` and the field components first. The adapters differ most here.

## Vue

- `IForm` takes `model` and `rules`; `IFormItem` takes `name`, the path of the value in the model. An item without `name` is not validated. Send the values that `finish` gives, not the model object. [1][3]
- Put `novalidate` on a form that has `type="email"` or `required` on a native control. Without it the browser shows its own message first, the form is not submitted, and `finishFailed` does not fire. [1]
- From 2026.12.21, `finishFailed` can carry `outOfDate: true` with no field errors: handle it, or a submit seems to do nothing. Keep changing state (counters, times, "checking" flags) out of the model. [1]
- `validate()` rejects on invalid fields, also with `outOfDate`; catch it. [2]
- From 2026.12.24, a template ref of the form has `setFieldErrors(errors, values)` for the errors of a 422 answer: pass the object of `finish` itself, and show what it returns in `unknown` and `stale`. The object of `validate()` does not work there. A dialog that keeps its form calls `resetFields()` before it writes the next record into the model. Older versions: `help` and `validate-status` of the item. `lookup pattern server-errors --adapter vue` prints the source. [2]
- Versions 2026.12.11 to 2026.12.18: a rule that only says `required` refuses a number, boolean, list, date or object. Give the rule its `type`. [1]

## React

- There is no form component. `IFormItem` shows the label, the hint and the `error` you give it. In the releases after 2026.12.27, `useIspaForm({ initial, fields, onSubmit })` keeps the values, checks the rules, sends once and takes the errors of a 422 answer: `form.props` on `<form>`, `form.item(name)` on `IFormItem`, `form.control(name)` on the field. With an older version, or a form library in the project, give `error` yourself. [4][5]
- `IInput`, `ITextarea` and `ICheckbox` give the browser event to `onChange`; the other fields give the new value. [4]
- A server action reads fields by `name`. [5]

## Blade

- `x-ispa::form` has no `model` or `rules`. Validate on the server (Laravel form request or `validate()`); `x-ispa::form-item` shows the first message of the error bag for its `name`. [6]
- Give the form item `html-for` and the control the same `id`, so that the label is tied to the field. [6]
- Give `method="put"` (or `patch`, `delete`) on `x-ispa::form`: it writes the CSRF token and the `_method` field itself, so do not add `@csrf` or `@method` again. [9]
- Fields post under `name` without JavaScript and refill from `old()`. [6]
- A form that a script sends with `fetch`, in the releases after 2026.12.27: `$ispaErrors(body.errors, { sent, form })` puts the messages of a 422 answer at their fields. [11]
- From 2026.12.25: `send-once` stops a second submit, `form-key` keeps forms with the same field names apart, `error-bag` names the bag to read. `lookup pattern send-once`, `lookup pattern same-field-names`. [9]

## Svelte and Astro

`IForm` checks with the rules of the browser and writes the message under the field; the message text goes in `data-value-missing` on the control. Fields send their value by `name`. [7][8]

## Saving

While a submit button of a Vue or React form is `loading`, the form is not sent again, also by Enter or `requestSubmit()`. In Blade, `send-once` does this from 2026.12.25. Set `loading` when the request starts and clear it when it ends. On failure keep the typed values and show the error. [2][4]

`formnovalidate` on a button skips the checks of the browser and of the pickers; `submit`, the rules of `IForm`, `loading` and `send-once` still work. `form.submit()` in a script raises no event and skips all of it: use `requestSubmit()`. The server validates every field and refuses duplicates in any case. `lookup contract form --body` has the table. [10]

After Back the browser fills fields without an event. A field whose value the page holds (`v-model`, `value`, `x-model`) goes back to the page's value; the others keep what was typed. [10]

## Sources

1. https://element.ispa.tech/guides/troubleshooting
2. https://element.ispa.tech/getting-started/vue and `lookup show form --notes`
3. packages/contracts/components/form-item.md (`lookup contract form-item --body`)
4. https://element.ispa.tech/getting-started/react
5. packages/react/README.md
6. packages/blade/resources/views/components/form-item.blade.php and input.blade.php (`lookup types form-item`, `types input`)
7. packages/svelte/README.md
8. packages/astro/README.md
9. packages/blade/resources/views/components/form.blade.php (`lookup types form`)
10. packages/contracts/components/form.md
11. packages/blade/docs/forms.md
