---
"@ispa-tech/element-core": patch
"@ispa-tech/element-css": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
"@ispa-tech/element-contracts": patch
---

Findings from the reference applications:

- **Alert**: `headingLevel` sets the level of the title in the outline of the page, 1 to 6. It stays 3 without it.
- **Select** (Vue, React, Blade): the list has the name of the field's label. It had the placeholder, such as "No coach" for the field "Coach". A test that finds the field by its label alone may now find the list as well: look for the role `combobox` with that name.
- **Modal** (React): `destroyOnClose` takes the content away after the dialog has closed, as in Vue.
- **React and Vue**: `routeLinks(navigate, { base })` makes a click handler for the element around the page. It gives plain clicks on the links that components draw from an `href` to the router of the application, so the page does not load again.
- **Form item**: the message under a field starts 2px lower in the web packages, and 6px lower in Blade, so the focus ring of the field does not touch it. The height of the item stays the same for a message of one line.
