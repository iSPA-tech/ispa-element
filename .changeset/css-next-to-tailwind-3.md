---
"@ispa-tech/element-css": patch
---

The compiled files build in a project with Tailwind 3. The margin of a button was reset in `@layer base`, which Tailwind 3 takes for its own directive and refuses in a file without `@tailwind base`; it is `@layer base.ispa` now. The rules in one container query stand together, which makes `table.css` smaller than it would be with the new layouts of the table.
