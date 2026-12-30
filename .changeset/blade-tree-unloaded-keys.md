---
"@ispa-tech/element-alpine": patch
---

Blade tree with `load-url` and `name`: a checked key whose node is not loaded yet is posted with the form. Before, it was left out, so saving the form took it away.
