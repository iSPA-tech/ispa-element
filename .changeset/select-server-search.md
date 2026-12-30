---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

A field whose options come from a server no longer offers the options of an older search as the result of the new one. Before, a person who typed new text and pressed Enter before the answer came chose the first result of the old text. This applies to `ISelect` with `filterOption` set to `false`, and to `IAutoComplete` of Vue: after new text nothing is active until new options come, and while `loading` is on with the old options they stay in sight but cannot be chosen.

New and optional: `optionsFor`, the text that `options` answer. With it the field also knows an answer that comes late, a request that failed and the time before a request is sent. A page that sets it should set it together with the options.

A chosen value keeps its label when a later answer does not hold it.
