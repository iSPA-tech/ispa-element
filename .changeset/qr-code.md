---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-qr-code` (and `<x-ispa::qr-code>`, `ispaQrCode` in `ispa-tech/element-blade`): a QR code drawn as one SVG path that stays sharp at any size, on a white ground with a quiet zone so a phone can read it in dark mode too. Text is stored as UTF-8, so Vietnamese diacritics scan back unchanged; a value too long for a QR code shows an error square instead of throwing. Optional centre icon (error correction forced to the highest level) and a Download button for `qr-code.svg`. Core gains `qrMatrix`, `qrPath`, `qrSvgFile` and `saveTextFile`, and depends on `qrcode-generator`.
