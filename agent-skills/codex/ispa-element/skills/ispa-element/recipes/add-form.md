# Add a form

1. Read [forms.md](../references/forms.md); adapters differ most here. `lookup mistakes form` lists what goes wrong.
2. `lookup show form form-item <field components...> --compact`. React has no form component: use `react:form-item` with `useIspaForm` (releases after 2026.12.27), or with the project's form library or state.
3. Choose the field by the kind of value: `lookup find "<need>"`, for example a date range, a quantity or several choices.
4. Vue: bind `vue:form.model` and `vue:form.rules`, and give each `vue:form-item.name` the path of its value. For the shape of a rule: `lookup show form --prop rules`.
   - The value of a rule's `validator` is `unknown`.
   - A number with a minimum or maximum needs `type: 'number'` in its rule.
   - Send the values of `vue:form.finish`, not of the submit event: only `finish` waits for the rules and, from 2026.12.24, for a picker whose typed text is no date. Answer `outOfDate` in `vue:form.finishFailed`.
5. Blade: the server validates; `blade:form-item.name` shows the message of the error bag. Svelte, Astro and HTML: the rules are the browser's.
6. Saving: set `vue:button.loading` when the request starts and clear it when it ends. Keep the typed values when it fails.
7. Try it: empty, wrong value, right value, a refused save, and a second press of Enter while it saves.
8. `lookup check <files>`, then type check, build and tests.
