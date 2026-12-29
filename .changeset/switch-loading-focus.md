---
'@ispa-tech/element-core': patch
'@ispa-tech/element-css': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
---

A loading switch keeps the keyboard focus and is announced as busy; it no longer carries the `disabled` attribute. It has `aria-disabled="true"` and `aria-busy="true"`, as a loading button has, looks the same, and no press toggles it. A page that styles or looks up `[disabled]` on a loading switch must use `[aria-busy="true"]`. What a form sends is unchanged: a named switch sends its current value while it is loading, and nothing when it is disabled. The Blade switch changes the same way.
