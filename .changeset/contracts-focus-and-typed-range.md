---
"@ispa-tech/element-contracts": patch
---

The contracts say three things the components already do: a popconfirm whose confirm was rejected puts the focus back on the button it started on (Cancel for a destructive action); dialogs over one another return the focus to the control of the page that opened the first one, in whatever order they close; and a typed end of a range that is out of order with an end that was not changed waits until the other end is typed or the focus leaves the control, in the date and in the time range picker. Also written down: where the focus goes when the control that opened a dialog is gone or cannot take it, and that a loading switch keeps the focus.
