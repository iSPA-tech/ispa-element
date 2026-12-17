---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-app-download` (and `<x-ispa::app-download>`, `ispaAppDownload` in `ispa-tech/element-blade`): the App Store and Google Play links of a mobile app as plain text buttons, with no store artwork (a site may put its own badge in the `ios` and `android` slots). Both links start with the same neutral look; once script has read the visitor's platform, only the colours of the matching store link change, so nothing moves. `qr` adds a QR code with a caption from the `md` breakpoint up, by CSS alone. Core gains `detectPlatform()`.
