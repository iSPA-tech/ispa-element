---
'@ispa-tech/element-core': patch
'@ispa-tech/element-tokens': patch
'@ispa-tech/element-contracts': patch
---

A drawer slides in from the edge it is on, on every platform. On the right and at the bottom the slide was missing: opening moves the focus into the panel while that is still off the screen, and the browser scrolled the dark area to it, so the panel stood in its place from the start. The slide is now also there without `data-motion="expressive"`, and the panel stays solid while only the dark area fades in. The same change is in the Blade package.
