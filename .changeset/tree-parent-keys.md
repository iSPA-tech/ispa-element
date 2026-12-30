---
"@ispa-tech/element-core": minor
"@ispa-tech/element-vue": minor
"@ispa-tech/element-react": minor
"@ispa-tech/element-svelte": minor
"@ispa-tech/element-html": minor
"@ispa-tech/element-astro": minor
"@ispa-tech/element-alpine": minor
"@ispa-tech/element-contracts": minor
---

Tree whose children load later: `parentKeys` gives the parent of each checked key that is not loaded. The parent then shows as half checked, and clearing it takes the key away. Without it such a key stays checked, as before: in a tree of permissions, a right that the person cleared with its parent was sent again. `data-unplaced` on the tree, and `unplacedKeys` in the `check` event of Vue and React, now say that such keys are there. In `<ispa-tree>` a hidden input with `data-part="unloaded"` in an item holds such a key. Blade has the prop `parent-keys`, which takes `pluck('parent_id', 'id')`, and its `check` event has the keys that are not loaded also without a `name`.
