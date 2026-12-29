---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

`IFormItem` outside an `IForm` ties its label to its control: the control gets a generated id, the same on the server and after hydration, or keeps its own. Several controls in one item are a group named by the label, so the label never names the wrong one; with a `name`, the label still points at the first control. Items inside a form are as before.
