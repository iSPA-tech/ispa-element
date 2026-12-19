---
'@ispa-tech/element-tokens': patch
'@ispa-tech/element-core': minor
'@ispa-tech/element-alpine': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': minor
---

The ticker (`i-ticker`, `<x-ispa::ticker>`) now moves at a steady pace: the new `speed` prop (pixels a second, default 60) sets how long one loop lasts from the measured width of the line, so a line of twenty items no longer runs three times faster than a line of three. `duration` now defaults to 0 and, when set above 0, replaces that measure. Core gains `marqueeSeconds(copyWidth, speed)`. Fixed: the `duration` of the ticker and of `i-logo-marquee` had no effect and every loop took 40s, because the tokens resolved `--animate-marquee` once on `:root`; it now sits in an `@theme inline` block and is read on the track.
