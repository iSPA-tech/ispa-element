---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-contracts': patch
---

`IIcon` draws its `svg` itself and no longer needs `@jamescoyle/vue-icon`. The package was an optional peer that every page loaded: without it the build passed and the page stayed empty. The props and the look are the same.

You can uninstall `@jamescoyle/vue-icon` if your own code does not use it. Vitest no longer needs a `server.deps.inline` setting for the icons.
