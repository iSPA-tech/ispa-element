---
"@ispa-tech/element-html": patch
---

`<ispa-popconfirm danger>`: the focus starts on Cancel, so a second Enter does not delete, as the contract says. It started on OK. After a rejected promise the focus goes back to the answer the panel started on. The Svelte and Astro `IPopconfirm` draw this tag and behave the same.
