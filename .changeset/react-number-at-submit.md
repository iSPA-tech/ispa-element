---
"@ispa-tech/element-react": patch
---

IInputNumber: a form that is submitted while the person is still in the field settles the number first, as on Enter and on leaving the field, so the page's state and the form data have the number that the field shows. Before, `requestSubmit()` in a script sent the last number in range while the field still showed another text. The submit goes on when the page has shown the number, or after one second when the page does not take it. Where several fields are read at a submit, it waits for each of them.
