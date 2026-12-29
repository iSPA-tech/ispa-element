---
"@ispa-tech/element-css": patch
"@ispa-tech/element-core": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
---

The drawer keeps the end of its header free for the close button. What `extra` holds, and a long title, lay under the button before: the last action of `extra` could not be pressed. A drawer with a short title and no `extra` looks the same. Markup copied into an HTML page needs no change.
