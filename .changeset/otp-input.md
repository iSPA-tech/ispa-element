---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-otp-input` (and `<x-ispa::otp-input>`, `ispaOtp` in `ispa-tech/element-blade`): one real field for a verification code, drawn as separate boxes. Typing, pasting ("12 34-56" gives `123456`), autofill from a text message and Backspace all work on that single field; `complete` fires once per finished code. Numeric or alphanumeric, optional masking, six boxes fit in 320px. Core gains `sanitizeOtp` and `activeCell`.
