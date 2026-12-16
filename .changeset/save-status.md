---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-save-status` (and `<x-ispa::save-status>`, `ispaSaveStatus` in `ispa-tech/element-blade`): a small line that says whether a form or document is saving, saved or failed, with a Retry button after a failure. Only `saved` and `error` are spoken, so a screen reader does not say "Saving…" on every autosave. "Saved 2 minutes ago" is computed in the browser and refreshed once a minute. In Blade a page script can drive it with the window event `ispa-save-status`. Core gains `relativeTime`.
