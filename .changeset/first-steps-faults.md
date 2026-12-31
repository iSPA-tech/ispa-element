---
"@ispa-tech/element-html": patch
"@ispa-tech/element-alpine": patch
---

Blade: a radio and a checkbox keep their focus ring next to `@tailwindcss/forms`, which Laravel Breeze installs. HTML: `<ispa-form>` shows a message that the page set with `setCustomValidity`, also on a field with `data-message`, and a pagination button with `aria-disabled="true"` does nothing.
