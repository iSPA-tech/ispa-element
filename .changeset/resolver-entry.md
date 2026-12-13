---
'@ispa-tech/element-vue': patch
---

`IspaElementResolver` has its own entry, `@ispa-tech/element-vue/resolver`, that loads in Node. A Vite config could not import it from the main entry, which reaches the components. The main entry still exports it.
