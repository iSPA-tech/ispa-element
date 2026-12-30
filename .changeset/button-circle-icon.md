---
"@ispa-tech/element-core": minor
"@ispa-tech/element-css": minor
"@ispa-tech/element-vue": minor
"@ispa-tech/element-react": minor
"@ispa-tech/element-svelte": minor
"@ispa-tech/element-astro": minor
"@ispa-tech/element-html": minor
"@ispa-tech/element-contracts": patch
---

A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.

Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.
