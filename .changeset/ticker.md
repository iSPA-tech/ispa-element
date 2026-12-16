---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-ticker` (and `<x-ispa::ticker>`, `ispaTicker` in `ispa-tech/element-blade`): one line of short news items, with an optional leading chip, that scrolls slowly and replaces the obsolete `<marquee>` of a top bar. A pause button is always shown while the loop runs; the pointer over the line, focus on a link and a hidden tab pause it as well. The server HTML holds the first copy only; the script adds the second (`aria-hidden`, `inert`) and starts the loop. Under reduced motion, or with `autoplay` off, there is no loop and the line scrolls sideways by hand. Core gains `watchDocumentHidden`.
