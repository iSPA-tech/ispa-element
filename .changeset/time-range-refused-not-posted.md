---
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
---

A time range with `autoSwap` false posts neither end while its fields show a pair that is refused. Before, the form sent the earlier pair and the server could not tell. This holds for `ispaTimePicker` (and `<x-ispa::time-range-picker>` of Blade), where the two hidden inputs are disabled for that time, and for `<ispa-picker>` (and `ITimeRangePicker` of Svelte and Astro), where the two native inputs lose their `name` for that time. A server that takes a missing field as "unchanged" should require both.
