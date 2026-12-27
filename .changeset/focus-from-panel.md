---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-alpine': patch
---

A dialog opened from an item of a dropdown, or from a button in a popover or a popconfirm, gives the focus back to the trigger of that panel when the panel has closed meanwhile. The focus used to be lost. This holds for every modal, drawer, lightbox and confirm, also in Svelte, Astro and Blade. New in the core: `ownPanel(panel, trigger)`.
