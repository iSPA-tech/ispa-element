---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-input-number` and `<x-ispa::input-number>` take `look="stepper"`: a minus button, the field and a plus button in one bordered row. The buttons are square, always visible and disabled at `min` and `max`; the text is centred and whole numbers (`precision` 0) open the numeric keypad. The row is 144px wide by default and fills a 320px column with `class="w-full"` at every size. Keyboard, clamping on leaving the field and `controls="false"` are unchanged, and the default look renders exactly as before. In Blade the buttons keep their room until Alpine starts them.
