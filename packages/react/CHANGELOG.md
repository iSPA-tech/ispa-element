# @ispa-tech/element-react

## 2026.12.17

### Patch Changes

- Updated dependencies [fccdfd0]
- Updated dependencies [2cec91f]
- Updated dependencies [4839239]
  - @ispa-tech/element-core@2026.12.17
  - @ispa-tech/element-css@2026.12.17

## 2026.12.16

### Patch Changes

- Updated dependencies [f266767]
  - @ispa-tech/element-core@2026.12.16
  - @ispa-tech/element-css@2026.12.16

## 2026.12.15

### Patch Changes

- Updated dependencies [0876b42]
  - @ispa-tech/element-core@2026.12.15
  - @ispa-tech/element-css@2026.12.15

## 2026.12.14

### Patch Changes

- 7797fae: A cleared value stays cleared. An app that starts with `useState<string>()` and stores what `onChange` gives sets `undefined` when the user clears a select, and the select then showed the choice from before again. In React Native this holds for every control that a form resets with `undefined`.

## 2026.12.13

### Patch Changes

- 6bf3f7f: Every control in a form item is described by the message of the item, and an `aria-describedby` of the page is kept before it.
  
  - Vue: the cascader, the color input, the one-time code and the segmented control, and the second field of the range picker and the time range picker. On the color input and the one-time code, an `aria-describedby` of the page is now on the text field, no longer on the root.
  - React: `IDatePicker`, `ITimePicker`, `IRangePicker`, `ITimeRangePicker`, `IInputNumber`, `ISlider`, `IRate`, `ISwitch`, `IChipGroup` and `ISegmented` did not read the form item. They now take its id, label, message, error state and required state like `IInput` does. A group with an `aria-label` of its own keeps that name.
  - Blade: on the cascader, the native select, the auto-complete, the radio group and the checkbox group, an `aria-describedby` of the page no longer replaces the error of the field. The color input and the one-time code put it on the text field, and the one-time code points at the error of its `name`.
- Updated dependencies [d2480d8]
  - @ispa-tech/element-core@2026.12.13
  - @ispa-tech/element-css@2026.12.13

## 2026.12.12

### Minor Changes

- cfd4a76: New package: components for React 18 and later, with the compiled styles of `@ispa-tech/element-css`: action bar, alert, badge, card, countdown, date picker, descriptions, drawer, popover, skeleton, steps, timeline, tree, avatar, avatar group, chip group, collapse, copy button, count, divider, empty, number field, progress, QR code, range picker, rating, rating summary, read more, result, segmented control, slider, spin, statistic, switch, tag, time picker, tooltip, usage meter, attention strip, badge count, breadcrumb, editable text, lightbox, popconfirm, stat strip, stat tile, time range picker, toggle button, button, text field, text area, select, checkbox, radio, form item, modal, tabs, table and pagination, with `IspaProvider` for the texts. It works in the App Router of Next.js: every component can stand in a server component, and those without a state send no script.

### Patch Changes

- Updated dependencies [b71a052]
- Updated dependencies [94d7a0c]
- Updated dependencies [7d80a5b]
- Updated dependencies [3f00311]
- Updated dependencies [0087440]
- Updated dependencies [11f3657]
- Updated dependencies [f3f8635]
- Updated dependencies [971b4af]
- Updated dependencies [621ab27]
- Updated dependencies [c1fada4]
- Updated dependencies [10c5f46]
  - @ispa-tech/element-core@2026.12.12
  - @ispa-tech/element-css@2026.12.12
