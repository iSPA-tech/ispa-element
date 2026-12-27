---
'@ispa-tech/element-react': patch
'@ispa-tech/element-svelte': patch
'@ispa-tech/element-alpine': patch
---

`IActionBar` in React, Svelte and Blade: while it shows, `--ispa-action-bar-offset` on the root element holds its height and gap, so what is fixed to the bottom of the window can stack above it. When it closes with the focus inside, the focus goes back to where it came from.
