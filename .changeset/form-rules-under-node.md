---
'@ispa-tech/element-core': patch
---

Form rules validate when Node loads the package without a bundler.

On a server render, and in a test runner that does not bundle dependencies (Vitest without `server.deps.inline`), every form rule failed with "Schema is not a constructor": Node loads the CommonJS build of async-validator and hands over its class under `default`. The core now takes the class from either shape, so a project needs no setting of its own for this.
