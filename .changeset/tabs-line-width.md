---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Fixed: the sliding line under the chosen tab of `tabs` (expressive layer) now matches the tab at every display scale. It was a 1px line stretched to the tab's width, and the browser rounds that 1px to whole screen pixels, so the line came out about 20% short at 125% display scale and about 34% long at 150%. The line now has the tab's real width and the scale only plays the change, as in `segmented`. The Blade `tabs` view changes with it: update the Alpine package and the Blade package together.
