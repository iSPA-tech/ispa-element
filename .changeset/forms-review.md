---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Forms and choice controls, after the component review.

- Rules: a validator may answer with its return value (it never settled before), and one that returns what its callback returns no
  longer always passes. Built-in messages name the field by its label and can be translated (`ispa.form.email`,
  `ispa.form.string-min` and so on; `RULE_MESSAGES` in the core).
- Form item: the message describes every control, and controls that a label cannot name take the label of the item. Switch, slider,
  rate, chip group and upload report change and blur, so a message leaves once the field is fixed. A failed submit, a label and an
  error summary link can focus a switch or an upload button. A disabled form disables slider, rate and drop zone.
- Slider: an arrow from a maximum off the step grid no longer skips a step; very small steps work.
- Upload: a drop respects `multiple`, a Blob from `beforeUpload` keeps the file name, unsafe addresses are not linked, and without an
  action the native input posts the files the list shows, dropped ones included.
- Blade: a switch with a `name` posts its value; boxes in the slot of a checkbox group post a list without `model-value`; checkboxes,
  checkbox groups and chip groups keep their value when another form of the page failed (`x-ispa::form` posts a hidden `_ispa_fields[]` input for this).
