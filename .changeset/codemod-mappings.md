---
'@ispa-tech/element-codemod': patch
---

The mappings now ship inside the codemod as `mappings.json`, with the migration notes in its README, instead of being read from the contracts. The rewrite output is the same. `--contracts <dir>` is now `--mappings <file>`, and `loadRules(file?)` takes a path to a mappings file.
