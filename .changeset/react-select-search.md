---
"@ispa-tech/element-core": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-contracts": patch
---

`ISelect` can search on a server: `onSearch` reports the typed text, `filterOption={false}` leaves the filter to the server, and `optionsFor` names the text that `options` answer, so that the result of an older search cannot be chosen. A chosen value keeps its label when a later answer does not hold it. Without these props the field works as before.
