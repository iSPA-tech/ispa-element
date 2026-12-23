---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Select, auto-complete and the text inputs after the component review (the Blade package has the same fixes):

- Select and auto-complete: Enter that chooses an option no longer submits the form around the field.
- Select: the chosen labels are read by screen readers, Backspace or Delete clears a closed single select with `allowClear`, and the clear button shows on touch screens. An option with the value `''` can be the chosen one.
- Select in Vue: a list whose options arrive after opening is placed beside the field, and the active option stays when the page passes a new `options` array.
- Select in Blade: a multiple select that the person emptied stays empty after a failed request. `x-ispa::form` posts the marker `_ispa_fields[]` for this.
- Input number: a value the page resets while the field has the focus no longer comes back, and very small numbers with `precision` no longer become NaN.
- Textarea: `autoSize` keeps its height on every key press. In Blade a first line break is kept.
- Input: the password button is a tab stop with one fixed name. A render during an input method's composition keeps the text.
- Select and the text inputs in Vue: the message of the form item describes the field for screen readers, and a select in a disabled form cannot be opened.
