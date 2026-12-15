---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
---

Segmented, pricing-toggle and upload no longer animate a size. The segmented indicator and the pricing-toggle highlight take their new width or height at once and play the change with `scale` from their start edge (`moveIndicator` in core, a FLIP move), so only `translate` and `scale` animate; at rest the scale is 1 and they look as before. The upload progress fill slides by `translate` like `i-progress`, mirrored right to left. Blade views follow (`ispa-tech/element-blade`).
