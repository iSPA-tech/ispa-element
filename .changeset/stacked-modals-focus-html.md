---
'@ispa-tech/element-html': patch
---

`<ispa-dialog>`: when a dialog closes together with, or under, another one, the focus goes back to the control of the page that opened the lower one, where the browser alone loses it. It also goes back when an open dialog is removed from the page. The Svelte and Astro modal and drawer draw this tag and behave the same.
