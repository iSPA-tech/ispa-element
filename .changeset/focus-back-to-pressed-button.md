---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-svelte': patch
'@ispa-tech/element-astro': patch
---

A dialog that was opened with the mouse gives the focus back to the button that was pressed in Safari too, where a press does not give a button the focus: it used to end on the page, and the next Tab started from the top. The same holds in every browser for a click that a script sends. When the last press was with a pointer, the button shows no focus ring. The lightbox and the command palette of Alpine and Blade now follow the same rules as the other dialogs when their opener is gone or cannot take the focus. New in the core: `invoker(dialog?)`, the control that opens a dialog now, and `enterStack(dialog)`, which keeps the dialogs under this one inert for a dialog that does not use `keepFocus`.
