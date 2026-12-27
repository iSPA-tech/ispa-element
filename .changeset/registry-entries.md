---
"@ispa-tech/element-contracts": patch
---

The component registry now covers `tag`, and each entry carries an example that the package's own tests run, the `variant` names of the button that draw the same, the values a package does not draw, and what the contract says about that package. The packed package ships `registry/` with `registry-manifest.json` (package versions, source commit, a hash of each file), exported as `@ispa-tech/element-contracts/registry/*` and `/registry-manifest.json`.
