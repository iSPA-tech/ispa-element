---
"@ispa-tech/element-react-native": patch
---

React Native: OK of `IPopconfirm` and `IModal` runs once, also when it is pressed again while the panel moves out; nothing in a panel that closes can be pressed. `IPopconfirm` stays open when `onConfirm` rejects or throws, as on the web, so that the person can try again; it closed before. It is no longer busy for ever when `onConfirm` succeeds and the app keeps `open` true. While the promise of `onOk` runs, `IModal` ignores Cancel, its close button, the dark area and the back button, and the two buttons are disabled; set `open` to close it all the same.
