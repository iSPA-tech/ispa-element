---
"@ispa-tech/element-core": patch
"@ispa-tech/element-css": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-html": patch
---

A select with several values keeps its arrow at the end of the field when the tags wrap, and `size` changes the height of the field and of its tags: an `xs` or `sm` field with one line of tags was 30px high. Without a search the field no longer has an empty line under tags that fit on one line. In Vue, React, Blade and HTML, and so in Svelte and Astro.
