---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

In Vue and Blade, an option with a description takes its accessible name from what it shows: "Binh Tran binh.tran". Before, an `aria-label` put a comma between the two, so that the name was not the text on screen. A test that finds such an option by its exact name needs the name without the comma.
