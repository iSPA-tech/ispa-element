---
"@ispa-tech/element-react-native": patch
---

React Native: when `IEditableText` gets another `value` while it is edited or saved, the edit ends: the text is not saved to the new record, and the late answer for the old one is dropped. An app that shows the new text early, or takes it back after a failure, is not affected. When the app gives a changed form of the saved text, such as `ANNE` for `Anne`, before the promise of `onSave` ends, the field shows it and `onChange` is not called. Give each record its own `key`.
