---
'@ispa-tech/element-contracts': patch
---

Blade pagination: a new page size goes to page 1. It kept the old page before, so an application that did not limit the page asked for one past the end and showed an empty list. `keep-on-resize="page"` keeps the number of the page while that page exists, and `keep-on-resize="item"` goes to the page of the first item on screen.
