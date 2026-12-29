---
'@ispa-tech/element-svelte': patch
'@ispa-tech/element-astro': patch
---

Svelte and Astro: `ITree` takes `empty` and says "No data" when it has no nodes, `ISwitch` takes `textOff`, and the slots `title` and `description` of the Astro `IPopconfirm` reach the page.

A tree whose nodes arrive later shows "No data" until they do. In Svelte pass `empty` for what should show meanwhile (`empty=""` for nothing), in Astro fill the slot `empty`. Move a message of the page's own for an empty tree there, or the page shows two.
