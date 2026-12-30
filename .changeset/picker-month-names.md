---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

The pickers read the month names that they write: with `format="D MMM YYYY"` a typed `16 jan 2026` is a date, in the locale of the field and in any case. Before, every typed text in such a format was refused. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
