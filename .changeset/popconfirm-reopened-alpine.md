---
"@ispa-tech/element-alpine": patch
---

`ispaPopconfirm`, and so `<x-ispa::popconfirm>`: a panel that was closed while OK was busy and opened again starts ready. Its buttons stayed disabled until the earlier promise settled, and that late answer ended the wait of the new panel.
