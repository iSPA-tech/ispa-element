---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
---

On a development server, `IButton` now says in the console when it gets a `variant` or a `size` it does not know: which value, what is drawn instead, and the supported values. Each wrong value is said once. The button looks as it did before. Test runs (`NODE_ENV=test`), production builds and pages without a bundler stay silent, and no prop type changed.
