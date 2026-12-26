---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-contracts': patch
---

A button that uses `done` or `doneFor` and has no icon is as wide as its label, like every other button. It grows smoothly when the spinner or the check appears, and shrinks again afterwards. Before, it kept an empty place for the icon, so the label stood off centre. A button with an icon of its own keeps one width in every state, as before. The same change is in the Blade package.
