---
"@ispa-tech/element-vue": patch
---

Components imported one by one, without the plugin, keep the default of every option the application does not give.

An application that provided only some options under `ISPA_ELEMENT_CONFIG` (for example `locale` and `icons`) got `config.formField is not a function` from an input outside a form item. `ISPA_ELEMENT_CONFIG` now takes a part of the options, and the README has a "Bundle size" section with the measured difference between the plugin and imports by name.
