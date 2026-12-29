---
'@ispa-tech/element-contracts': patch
---

Component registry: four corrections. `contract.adapter_notes` leaves out a paragraph that names the package only to compare another one with it. `api.native_props` (new) lists a native attribute that shares a name with a contract prop and takes another kind of value, such as `title` of the React, Svelte and Astro skeleton; the contract prop is now in `api.missing.props` instead of `api.inherited`. A default no longer names a private constant. The Blade pricing toggle has its usage comment instead of the licence line.
