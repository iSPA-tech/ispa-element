---
"@ispa-tech/element-core": patch
"@ispa-tech/element-css": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
"@ispa-tech/element-vue": patch
---

Small pagination is larger on a touch device, and its arrows no longer drop to a line of their own in Vue.

What changes for a page:

- `size="xs"` (the small pagination, also the one under a table): on a touch device the page buttons and step arrows are 32px instead of 24px, and the page size select and the page field of `simple` are as high. With a mouse nothing changes. This holds for Vue, Blade and the compiled CSS (HTML, React, Svelte, Astro).
- Vue: on a touch device the simple form is now taken earlier, because the buttons need more room.
- Vue: previous, the pages and next stay on one line. When the total text does not fit beside them it takes a line of its own.
