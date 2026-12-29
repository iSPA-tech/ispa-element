---
"@ispa-tech/element-contracts": patch
"@ispa-tech/element-vue": patch
---

The action bar contract no longer lists an `update:modelValue` event: no adapter ever sent one, and the bar never changes `modelValue` itself. Nothing changes at run time. `v-model` on the Vue `i-action-bar` stays valid.
