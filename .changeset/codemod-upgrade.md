---
"@ispa-tech/element-codemod": minor
---

New commands `check`, `upgrade`, `verify` and `undo` keep the iSPA Element version of a project and its workspaces in step. `upgrade --version 2027.1.1` pins dependencies and devDependencies, has a dry run and migration notes, and can be undone. It runs no install: it prints the command of the package manager. Peer ranges, Composer and Flutter are only reported.
