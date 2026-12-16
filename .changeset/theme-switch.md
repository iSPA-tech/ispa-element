---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-theme-switch` (and `<x-ispa::theme-switch>`, `ispaThemeSwitch` in `ispa-tech/element-blade`): choose light, dark or the system theme (three icon buttons), or one button that flips between light and dark. The choice is kept in `localStorage['ispa.theme']` and written to `<html data-theme>`; `system` follows the OS while the page is open, and several switches on a page stay in step. Under `data-motion="expressive"` the new theme grows from the pressed button as a circle, driven from script with no stylesheet, and only where `document.startViewTransition` exists and reduced motion is off. `<x-ispa::theme-head />` prints a small inline script for `<head>` that applies the stored theme before the first paint; a Vue app calls `applyTheme(readTheme())` before `mount`. Core gains `readTheme`, `applyTheme`, `changeTheme`, `resolveTheme`, `watchSystemTheme` and `watchTheme`.
