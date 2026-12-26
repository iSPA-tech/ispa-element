---
"@ispa-tech/element-svelte": patch
---

Svelte modal: a dialog that a script closes and opens again at once stays open. The `close` event of the first close arrived after the reopen and closed the new dialog, and an OK that answered late did the same.
