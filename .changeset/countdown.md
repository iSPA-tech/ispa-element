---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-countdown` (and `<x-ispa::countdown>`, `ispaCountdown` in `ispa-tech/element-blade`): the time left until a date in days, hours, minutes and seconds. Every tick is computed from the clock, so a tab left in the background shows the right time when it is visible again, and a target in the past or an invalid one shows the ended state at once. The server writes `--` in every box and the date as a `<time>`, so a cached page stays correct and nothing moves. Core gains `countdownParts`, `startCountdown`, `countdownTarget` and `countdownWords`.
