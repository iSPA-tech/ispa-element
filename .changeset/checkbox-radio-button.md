---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-codemod': patch
---

`i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.

`i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
