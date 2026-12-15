---
'@ispa-tech/element-vue': patch
---

`i-progress` and the Blade `progress` line no longer animate `width`: the fill is as wide as the track and slides by the part not done (`translate`, mirrored right to left), as the expressive layer asks. The look at rest is unchanged (parity gate 0 px). The circle keeps its `stroke-dashoffset` transition (`ispa-tech/element-blade`).
