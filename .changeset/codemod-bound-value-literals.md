---
'@ispa-tech/element-codemod': patch
---

A bound value goes through a contract's value table only where it is a value of the expression: the whole expression, a branch of a ternary, or a fallback after `||` or `??`. A literal that is compared or passed to a call stays as it is. Before, `:type="status === 'pending' ? 'primary' : 'default'"` came out with `'pending'` replaced by the table's catch-all value.
