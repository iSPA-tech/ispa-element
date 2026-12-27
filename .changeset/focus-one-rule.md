---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-alpine': patch
---

One rule says where the focus goes after a dialog: to the control that opened it, else to the button of the menu or panel that control was in, else the same for the dialog under it. A dialog that a script opened over another one while nothing had the focus, and in plain HTML a dialog that opens in the task in which the one under it closes, no longer leave the focus on the body. An action bar, an alert and a banner that close with the focus inside follow the same rule: when the control that had the focus before is loading, disabled or hidden, the focus waits beside it and moves on to it. This also holds in Svelte, Astro and Blade.
