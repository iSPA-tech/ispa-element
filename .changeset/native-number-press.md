---
"@ispa-tech/element-react-native": patch
---

React Native: a number field no longer shows one number while a button saves an older one. A press or a long press on a control of the package settles the number that is being typed first (nearest limit, `precision`, unreadable text goes back), and its `onPress` runs after the app has the new number. The field keeps the focus and the keyboard. A `Pressable` of your own does not do this: call `Keyboard.dismiss()` in its `onPressIn`. When the app does not take a settled number, the field shows the value of the app again.
