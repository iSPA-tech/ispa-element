---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-input` and `<x-ispa::input>` with `type="email"` take `suggest`. When the field loses the focus and the domain looks like a typo of a known mail domain (`name@gmial.com`), a line under the field offers the corrected address as a button; `suggestDomains` replaces the list. It is a hint only: no error state, and the form still submits what was typed. Without the option nothing changes. New core helper `suggestEmailDomain` (Damerau-Levenshtein distance of at most two on the domain), a new Alpine data component `ispaEmailSuggest` for Blade, and the string `ispa.input.email-suggest`.
