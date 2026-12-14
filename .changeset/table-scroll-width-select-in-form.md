---
'@ispa-tech/element-vue': patch
---

More ant-design parity for tables and forms:
- A sideways-scrolling table (`scroll.x` of `true` or `'max-content'` too) is never narrower than its box.
- Its empty row keeps ant-design's 16px box, so a small or middle table's empty row is as tall as before.
- A pagination `total` of 0 counts the records given.
- Table and form text use ant-design's line height as a ratio (1.5714), so smaller text in a cell or a form keeps its own line height.
- A select fills an `i-form-item` as it filled an ant-design form item.
