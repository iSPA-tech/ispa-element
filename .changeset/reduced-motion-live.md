---
'@ispa-tech/element-core': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Fixed: turning on reduced motion while a page is open now stops automatic movement at once. Before, the carousel autoplay and the rotation of `banner`, `tabs` autoplay and the `text-effect` keyword read the OS setting only when they started, so they kept moving. `createRotator` and `createCarousel` now read the setting at every step: while reduced motion is on they hold still, and they continue when it is turned off. The pause the person chose is kept. CSS loops (ticker, logo marquee) already followed the setting live.
