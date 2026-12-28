---
"@ispa-tech/element-html": patch
---

`<ispa-popconfirm>`: when the promise given to `event.detail.wait()` rejects, the panel stays open, OK stops being busy and the focus goes back to the answer the panel started on (OK, or Cancel for a destructive question), so the person can try again, as the contract says. It used to close. The press of the button still goes on only when the promise fulfils. The Svelte and Astro `IPopconfirm` draw this tag and behave the same.
