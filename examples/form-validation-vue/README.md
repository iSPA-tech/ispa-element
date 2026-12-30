# Form validation (Vue 3, iSPA Element)

Ten small forms, one file for each case, with the published packages 2026.12.24. The value of a validator is `unknown`, and every example asks what it is before it uses it (`src/narrow.ts`).

```sh
npm ci
npm run dev
npm run build                     # type check (strict) and production build
npx playwright install chromium   # once
npm run test:browser              # starts its own dev server on port 4471
```

| Case | File in `src/cases` | Shows |
|---|---|---|
| FormRule | `form-rule.vue` | Rules in an object of their own, and why it needs the annotation |
| Required number | `required-number.vue` | Empty is `null`; 0 passes; a number typed in a text field is a string |
| Required boolean | `required-boolean.vue` | "Was it answered?" and "is it ticked?" are two rules |
| Date | `date.vue` | A picker with `value-format`, a typed date, days that do not exist |
| Custom synchronous validator | `custom-sync.vue` | `true`, `false` with `message`, an Error |
| Custom asynchronous validator | `custom-async.vue` | One request for each value; a failed request; late answers |
| Cross-field | `cross-field.vue` | Check the second field again when the first changes |
| Server-side | `server-side.vue` | A refusal after `finish`, on its field and with the focus |
| outOfDate | `out-of-date.vue` | A submit that gave up, and a `validate()` that a newer one replaced |
| Multiple errors | `multiple-errors.vue` | All messages, the first only, a list from one validator, a warning, the error summary |

## Good to know

- **The import of `FormRule`.** `@ispa-tech/element-vue` exports it, with `NamePath`, from 2026.12.23 on. With an older release, take it from `@ispa-tech/element-core`.
- **A validator must answer.** One that returns nothing and never calls the callback leaves the submit waiting for ever.
- **A promise that resolves passes**, also `async () => false`. Throw to refuse.
- **Cancelling.** The form ignores the answer of a check that a newer one of the field replaced. It does not stop the request and gives the validator no signal. `resetFields()` and removing the form end a waiting submit without an event, so a page that shows a loading state must end it itself.
- **A submit can run the rules more than once**, when a value changes in the meantime. Keep the answers of a server for each value.
- **Errors of a server** go to `setFieldErrors(errors, values)` of the form, from 2026.12.24 on. It shows each message at its field, moves the focus and removes a message when the value changes. It returns the errors that no field shows, and the page has to tell those.
- **In tests**, the message of a field is in the page twice (once for screen readers). Ask for the accessible description of the control, as `e2e/cases.e2e.ts` does.

The server in `src/fake-server.ts` is invented; nothing leaves the browser. The tests run in Chromium only.
