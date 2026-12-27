---
"@ispa-tech/element-react": patch
---

`IPopconfirm` with `danger`: the focus starts on Cancel, so a second Enter does not delete, as the contract says and as the Vue component does. It started on OK. After a rejected `onConfirm` the focus goes back to the answer the panel started on.
