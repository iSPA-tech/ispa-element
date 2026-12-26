---
'@ispa-tech/element-react': patch
'@ispa-tech/element-react-native': patch
---

A cleared value stays cleared. An app that starts with `useState<string>()` and stores what `onChange` gives sets `undefined` when the user clears a select, and the select then showed the choice from before again. In React Native this holds for every control that a form resets with `undefined`.
