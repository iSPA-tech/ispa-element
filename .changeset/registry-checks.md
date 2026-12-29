---
'@ispa-tech/element-contracts': patch
---

Component registry: `checks` (new) says for each entry which facts behind the names an independent check compared with the packed package, how, and which names it had to leave out: types, required props, defaults, two-way bindings, event and slot signatures, exposed members, importable types, deprecated props and the stylesheet. `states.props` of Blade and `states.models` of Vue, React and Svelte can now be `verified`. Corrected: the `day` slot of the Vue calendar hands over `inMonth` and `isToday`, and types are read with the compiler options of the packages, so `focus` of the two range pickers and an event of the collapse have their exact type.
