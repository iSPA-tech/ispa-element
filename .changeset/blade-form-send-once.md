---
'@ispa-tech/element-alpine': patch
---

Blade: `<x-ispa::form send-once>` lets the first submit pass and stops the next ones until the page is replaced: a double click, Enter after a click, another submit button, `requestSubmit()`. The pressed button keeps its name and value, and a submit that was refused or prevented does not hold the form. `send-once="5000"` opens it again after that time; `ispa-send-wait` with a promise holds a form that the page sends itself. A form opens again when a `beforeunload` question keeps the page. It is off by default and does not replace a check on the server.
