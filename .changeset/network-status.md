---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-network-status` (and `<x-ispa::network-status>`, `ispaNetworkStatus` in `ispa-tech/element-blade`): a small bar that says when the connection is lost and, for 3 seconds, when it is back. It shows nothing while the page is online, and its `role="status"` element is already in the page so the first change is spoken. Core gains `watchNetwork` and `networkNotice`.
