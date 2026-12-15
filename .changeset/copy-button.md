---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-copy-button` (and `<x-ispa::copy-button>`, `ispaCopyButton` in `ispa-tech/element-blade`): a button that copies a `value` or the text of a `target` element, shows Copied with a check for a moment and announces it through a polite live region. It falls back to `execCommand('copy')` outside a secure context and, when both fail, shows a failed label and selects the target text. Core gains `copyText`.
