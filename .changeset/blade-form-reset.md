---
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-blade": patch
---

Blade: a reset of a form now puts every control back. Before, the date, time and range pickers showed their first value after a reset and still sent the one chosen before it; the select, switch, cascader, tree and sortable list kept their changed value.
