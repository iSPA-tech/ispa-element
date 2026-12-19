---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-upload` (and `ispaUpload` behind `<x-ispa::upload>`) now raises `reject` with the files that `accept` turned away, from a drop or from the file dialog, so the page can tell the person why nothing was added: the Vue component emits `reject(files)` and Alpine dispatches `reject` with `{ files }` on the root. Before, those files were dropped with no word. `acceptsFile` in core now reads `*` and `*/*` as every file, as the file input does, instead of turning every file away.
