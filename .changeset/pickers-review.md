---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Pickers after the component review (the Blade package has the same fixes):

- Date, range, time and time range picker: Tab and Shift+Tab move between the stops of the panel, so OK, Now, the presets and the header buttons are reachable from the keyboard. The panel closes when the focus would leave it.
- Range and time range picker can be typed field by field. Text typed while the panel is open is no longer lost in Alpine. The end can be chosen before the start.
- A typed time that does not exist (`10:75`) is refused. A week shows the year it belongs to (new token `GGGG`).
- Calendar: "+N more" opens the rest of the day, and an event address that runs code is not a link.
- Cascader: a disabled option disables everything under it. Enter checks a branch with `multiple`, Backspace or Delete clears a single value, and paths that are not loaded stay in the value.
- OTP input: `complete` fires again for the same code after the page cleared it. Color input: a pasted colour with spaces is read, black can be picked from empty, and Alpine reports one `change` for each pick.
