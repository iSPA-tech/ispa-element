---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
---

`applyTheme` and `readTheme` are exported by the adapter, so the line that applies the stored theme at start-up no longer imports `@ispa-tech/element-core`, which the install commands do not add. With pnpm that import did not resolve. An import from the core package keeps working.
