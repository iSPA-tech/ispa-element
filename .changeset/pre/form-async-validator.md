---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-core': patch
'@ispa-tech/element-contracts': patch
---

i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
