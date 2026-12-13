---
"@ispa-tech/element-core": patch
---

Floating panels (popconfirm, tooltip, select and auto-complete lists) write their position as `!important`, so a page built with Tailwind's `important` mode no longer pins them to the top-left corner.
