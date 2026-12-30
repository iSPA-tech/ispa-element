---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

A theme chosen in one tab is shown in the other open tabs of the site. A switch that follows the system no longer stores its own `system` over the choice made in another tab. `element-core` has a new function `showTheme`, which shows a theme and stores nothing.
