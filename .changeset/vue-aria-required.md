---
"@ispa-tech/element-vue": patch
---

A required `i-form-item` now sets `aria-required` on the field inside it for `i-input`, `i-textarea`, `i-input-number`, `i-select`, `i-auto-complete`, `i-cascader`, `i-otp-input` and `i-color-input`, as the contract says. Before, a screen reader heard only checkboxes, radio groups, segmented controls and switches as required; the star is hidden from it. An `aria-required` that the page passes wins.
