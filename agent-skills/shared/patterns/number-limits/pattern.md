---
title: Number field with a minimum and maximum
summary: min and max replace a typed value without a message.
en: [number input, input number limits, min max, value clamped, number changes after leaving the field]
vi: [ô nhập số, giới hạn số, tự đổi số đã nhập, giá trị tối thiểu tối đa]
---

## Dependencies

- `lookup contract input-number --body` has the table per adapter.

## Behaviour

- Vue, React and Blade with Alpine: leaving the field, or Enter, moves a typed number to the nearest limit, so no rule or server ever sees it.
- Svelte, Astro and HTML: a native number field; the browser refuses the submit and says why, unless the form has `novalidate` or the button `formnovalidate`.
- To let a rule or the server answer, leave `min` and `max` out and give the limits to the rule.

## Accessibility

- The limits are announced on the field.

## Common mistakes

- Relying on `min` and `max` as validation: check on the server.
- Vue, saving after `await form.validate()` with the focus still in the field (Ctrl+S, autosave): from the release after 2026.12.25 the call rejects when the typed text is not the value yet. Older releases give the value before. Submit the form instead: that reads the text first.
