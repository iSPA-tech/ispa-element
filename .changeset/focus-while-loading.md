---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-alpine': patch
---

A dialog that closes while the button that opened it cannot take the focus (its area starts to load, it is disabled, or it is taken off the page) no longer leaves the focus on the body. The focus waits on the nearest element around the button, which carries `tabindex="-1"` for that time, and goes on to the button as soon as it can take the focus, unless the person has moved on. When the button is gone for good the focus stays there, so Tab goes on from that place. This holds for every modal, drawer, lightbox and confirm, also in Svelte, Astro and Blade.
