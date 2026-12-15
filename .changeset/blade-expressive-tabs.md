---
'@ispa-tech/element-alpine': patch
---

Blade tabs gain the expressive sliding indicator that `i-tabs` has: under `data-motion="expressive"` (line type, no reduced motion) `ispaTabs` shows the line under the chosen tab and slides it to the next one, re-placing it when the tabs resize (a web font arriving). Without the switch the markup and the look are unchanged. The Blade table's selected-row tint now fades in 150ms under the switch, as the Vue table does (`ispa-tech/element-blade`).
