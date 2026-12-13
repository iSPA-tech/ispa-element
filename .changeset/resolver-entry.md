---
'@ispa-tech/element-vue': patch
---

`IspaElementResolver` has its own entry, `@ispa-tech/element-vue/resolver`, that loads in Node. A Vite config could not import it from the main entry, which reaches the components. The entry ships as ESM and CommonJS, so a `vite.config.js` in a project without `"type": "module"` can load it too. The main entry still exports it.
