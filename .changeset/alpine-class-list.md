---
"@ispa-tech/element-alpine": patch
---

`dist/classes.txt` now also lists `hidden`, `motion-reduce:hidden`, `cursor-not-allowed` and `text-ink-faint`, which the plugin adds to the markup of a select, a table, a ticker and a tree. A site that uses the plugin without the Blade package and did not write these names itself missed their styles.
