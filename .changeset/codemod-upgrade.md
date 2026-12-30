---
"@ispa-tech/element-codemod": minor
---

New commands `check`, `upgrade`, `verify` and `undo` keep the iSPA Element version of a project and its workspaces in step. `upgrade --version 2027.1.1` pins dependencies and devDependencies, has a dry run and migration notes, writes the lock file only with `--install` (npm or pnpm, without scripts), and puts every file back when something fails. Peer ranges, Composer and Flutter are only reported.
