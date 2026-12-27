---
"@ispa-tech/element-alpine": patch
---

`ispaPopconfirm` takes `danger`: the focus then starts on Cancel, so a second Enter does not delete, as the contract says. `<x-ispa::popconfirm ok-type="danger">` of the Blade package passes it. Both started on OK.
