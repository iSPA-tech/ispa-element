---
'@ispa-tech/element-contracts': minor
---

The contract schema and the `Contract` type no longer have `replaces` and `also_replaces`, and the `Replaces` type is gone. A contract that still carries either field is now invalid. The migration mappings live in `@ispa-tech/element-codemod`.
