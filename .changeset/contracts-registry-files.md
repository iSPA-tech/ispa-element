---
"@ispa-tech/element-contracts": patch
---

The registry of the eight core components can be written as files and ships with the package in `registry/`: a small `index.json` (which adapter has which component, how to install each adapter) and one `<adapter>/<component>.json` with the import line, the adapter's own names for props, events and slots, and what it lacks. New commands: `contracts registry --dir <dir>`, `--check <dir>` (fails when the stored files are out of date) and `--manifest <file>` (versions, commit and a hash of each file).
