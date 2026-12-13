---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-codemod': minor
---

Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.

One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.

Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.
