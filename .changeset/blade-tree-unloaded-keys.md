---
"@ispa-tech/element-alpine": patch
---

Blade tree with `load-url` and `name`: a checked key whose node is not loaded yet is posted with the form. Before, it was left out, so saving the form took it away. An empty `tree-data` posts the checked keys as well. Update the Composer package and the script of this package together: with an older script those keys are left out as before.
