---
"@ispa-tech/element-vue": major
---

Breaking: the plugin option `provideFormItem` is removed. Nothing in the admin links another library's form control to an `i-form-item` any more. The `formField` option, which links element inputs to a foreign form item, is unchanged. The `./antd-theme` entry stays for now: base-admin's compat bridge for hub modules still builds its Ant Design theme with it.
