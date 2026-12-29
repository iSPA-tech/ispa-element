---
"@ispa-tech/element-contracts": patch
---

The contracts no longer ask for `aria-required` on a checkbox group or a chip group: ARIA does not allow it on `group`, and no adapter set it. They now say what each adapter does with a required form item. Nothing changes at run time.
