---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
"@ispa-tech/element-react-native": patch
---

A stat tile draws the currency sign on the side the locale writes it, as in Vue: `$187,268` and no longer `187,268 $`. A negative amount reads `-$187,268` in every adapter; Vue wrote `$-187,268`.
