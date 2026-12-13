---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-contracts': patch
---

The `xs` control size is 24px high, as Ant Design's small (it was 26px). Buttons, inputs, input-numbers, selects, auto-completes and radio buttons at `xs` now sit at the same height as the small controls they replace, and the pagination's page-size select matches the 24px pagination row. 24px is also the WCAG 2.2 minimum target size. The Blade `x-ispa::button` at `xs` gets the same height.
