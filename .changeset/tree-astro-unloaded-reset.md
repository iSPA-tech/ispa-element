---
"@ispa-tech/element-astro": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-svelte": patch
---

Tree: the Astro component sends a checked key whose node is not in `items`. Before, it was left out, so saving the form took it away. `<ispa-tree>` draws its boxes again after a reset of the form.
