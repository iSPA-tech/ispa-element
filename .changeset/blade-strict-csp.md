---
"@ispa-tech/element-alpine": patch
---

Blade: the components work under a Content Security Policy without `'unsafe-eval'`, with the official build `@alpinejs/csp`. The views no longer write `JSON.parse(…)`, arrow functions or assignments to elements in their expressions; the logic of the input, textarea, tag, avatar, announcement pill, indeterminate checkbox and page size changer is in `@ispa-tech/element-alpine`. Update the Composer package and `@ispa-tech/element-alpine` together, as always: the new views need the new script. `\IspaTech\Element\Blade\Js::from($value)` writes a PHP value into an expression that this build can read. `packages/blade/docs/csp.md` has the policy and the limits.
