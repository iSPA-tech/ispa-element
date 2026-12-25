---
'@ispa-tech/element-svelte': patch
---

`IFormItem`: the label keeps the id that the script gives it. A select or a date picker in the item lost its accessible name as soon as the item changed, for example when a server answered with an error.
