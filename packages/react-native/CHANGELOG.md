# @ispa-tech/element-react-native

## 2026.12.16

### Patch Changes

- Updated dependencies [f266767]
  - @ispa-tech/element-core@2026.12.16

## 2026.12.15

### Patch Changes

- Updated dependencies [0876b42]
  - @ispa-tech/element-core@2026.12.15

## 2026.12.14

### Patch Changes

- 7797fae: A cleared value stays cleared. An app that starts with `useState<string>()` and stores what `onChange` gives sets `undefined` when the user clears a select, and the select then showed the choice from before again. In React Native this holds for every control that a form resets with `undefined`.
- fd6327c: The cards of a table are drawn whole on a screen that does not scroll. They were cut off after their first line there; inside a `ScrollView` they were right.

## 2026.12.13

### Minor Changes

- d2480d8: The first release of the native components for mobile apps, over 60 of them, with the names and the props of `@ispa-tech/element-react`:
  
  - React Native: `@ispa-tech/element-react-native` on npm. Plain views without a Tailwind engine, Reanimated or a gesture library, for Expo and for React Native 0.81 or later.
  - Flutter: `ispa_element` on pub.dev, for Flutter 3.44 or later.
  
  `@ispa-tech/element-core` can be imported by part, such as `@ispa-tech/element-core/table`, and reads a countdown aloud in an engine without `Intl.ListFormat`.

### Patch Changes

- Updated dependencies [d2480d8]
  - @ispa-tech/element-core@2026.12.13
