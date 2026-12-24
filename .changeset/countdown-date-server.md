---
'@ispa-tech/element-vue': patch
---

The countdown writes its date in UTC on a server, and in the time zone of the reader as soon as the page runs. Before, a server in another time zone made the two pages differ.
