---
"@ispa-tech/element-vue": patch
---

Upload: a `beforeUpload` check that answers late no longer puts an older file in the place of a newer one, goes past `maxCount` or starts an upload after the control has left the page, and a file list that the page sets to `null` or `undefined` (a form reset) is shown empty. Nor does it put its file into the list of another record that the page has opened meanwhile, or into a form that was reset. When the page puts another list in place during the check, the files that were dropped are named under the control, and `reject` has them with the reason `replaced`.
