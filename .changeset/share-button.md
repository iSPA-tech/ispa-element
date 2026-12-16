---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-share-button` (and `<x-ispa::share-button>`, `ispaShareButton` in `ispa-tech/element-blade`): opens the share sheet of the device where the browser has the Web Share API (a closed sheet is silent), and otherwise a small menu of plain share links for Facebook, X, LinkedIn and email plus a copy-link item. The menu is a `<details>` in the server HTML, so the links work without JavaScript; it closes on Escape, on a press outside and when the focus leaves, and the arrow keys move between the items. Core gains `shareTargets`, `canNativeShare` and `nativeShare`.
