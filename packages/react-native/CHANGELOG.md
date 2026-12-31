# @ispa-tech/element-react-native

## 2026.12.28

### Patch Changes

- 8e67595: React Native: OK of `IPopconfirm` and `IModal` runs once, also when it is pressed again while the panel moves out; nothing in a panel that closes can be pressed. `IPopconfirm` stays open when `onConfirm` rejects or throws, as on the web, so that the person can try again; it closed before. It is no longer busy for ever when `onConfirm` succeeds and the app keeps `open` true. While the promise of `onOk` runs, `IModal` ignores Cancel, its close button, the dark area and the back button, and the two buttons are disabled; set `open` to close it all the same.
- 4718884: React Native: `ICheckboxGroup` with `value={null}`, as a server may send it, shows nothing chosen and no longer throws.
- f77183c: React Native: when `IEditableText` gets another `value` while it is edited or saved, the edit ends: the text is not saved to the new record, and the late answer for the old one is dropped. An app that shows the new text early, or takes it back after a failure, is not affected. When the app gives a changed form of the saved text, such as `ANNE` for `Anne`, before the promise of `onSave` ends, the field shows it and `onChange` is not called. Give each record its own `key`.
- e78e3c1: React Native: a number field no longer shows one number while a button saves an older one. A press or a long press on a control of the package settles the number that is being typed first (nearest limit, `precision`, unreadable text goes back), and its `onPress` runs after the app has the new number. The field keeps the focus and the keyboard. A `Pressable` of your own does not do this: call `Keyboard.dismiss()` in its `onPressIn`. When the app does not take a settled number, the field shows the value of the app again.
- 69e91ea: React Native: OK in the time, time range, date and range picker takes the time that stands in the band, also while a column still turns; it took the time from before. In a range, the late rest of the start column no longer changes the end. A preset on a day that `disabledDate` blocks is disabled.
- Updated dependencies [6647579]
- Updated dependencies [1d06d20]
- Updated dependencies [8762b6e]
  - @ispa-tech/element-core@2026.12.28

## 2026.12.27

### Patch Changes

- Updated dependencies [e7acc9e]
- Updated dependencies [269d8c9]
- Updated dependencies [5accc35]
  - @ispa-tech/element-core@2026.12.27

## 2026.12.26

### Patch Changes

- 82c2c93: The npm page of each package links to the documentation and to the issue tracker.
- Updated dependencies [bf2dda5]
- Updated dependencies [e373e1a]
- Updated dependencies [e373e1a]
- Updated dependencies [82c2c93]
- Updated dependencies [af60899]
- Updated dependencies [e373e1a]
  - @ispa-tech/element-core@2026.12.26

## 2026.12.25

### Patch Changes

- e0963e2: Tree and ChipGroup in Vue, React, Svelte and React Native: a checked key whose node or option is not loaded yet stays in the value. Before, ticking any other box of a tree with `loadData`, or any chip of a group with several values, took it away without a word. A native form posts such a value of a ChipGroup with a `name` as well, and of the Svelte tree.
  
  This changes what you save when a key no longer exists: it has no box, so the person cannot take it away, and it is sent back at each save. If your server refuses unknown keys, drop them when everything is loaded: `checked = checked.filter((key) => allKeys.has(key))`.
- Updated dependencies [e0963e2]
- Updated dependencies [a1c14a7]
- Updated dependencies [63d9a90]
- Updated dependencies [63d9a90]
- Updated dependencies [2d88db8]
- Updated dependencies [2d88db8]
- Updated dependencies [4fc8d1f]
  - @ispa-tech/element-core@2026.12.25

## 2026.12.24

### Minor Changes

- 74c7794: Pagination: `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page. `ITable` takes it in its `pagination`. The defaults do not change: `item` in Vue, `page` in React, Svelte, React Native and Flutter (`IPaginationKeep`). `element-core` exports the rule as `pageAfterResize`.

### Patch Changes

- Updated dependencies [8a177dc]
- Updated dependencies [06bb236]
- Updated dependencies [74c7794]
- Updated dependencies [9a32955]
- Updated dependencies [34cf6a0]
- Updated dependencies [de4df31]
  - @ispa-tech/element-core@2026.12.24

## 2026.12.23

### Patch Changes

- 265d1a4: A stat tile draws the currency sign on the side the locale writes it, as in Vue: `$187,268` and no longer `187,268 $`. A negative amount reads `-$187,268` in every adapter; Vue wrote `$-187,268`.
- Updated dependencies [9c70532]
- Updated dependencies [265d1a4]
  - @ispa-tech/element-core@2026.12.23

## 2026.12.22

First stable release under the shared CalVer number; no change since 2026.12.21.

## 2026.12.21

### Patch Changes

- e07edfd: `ITimePicker` and the other time columns: when two columns come to rest at the same moment, both keep their place. `ISegmented`: the chosen option stays readable on a dark theme with light edges.
- f8e3bec: Rating summary: English says "1 star" and "1 review", not "1 stars" and "1 reviews", as the Vue component already did. The Blade component does the same.
  
  The two texts have keys of their own: `ispa.rating-summary.star` (`{n} star`) and `ispa.rating-summary.review` (`{count} review`). A page that gives its own texts should add both, beside `ispa.rating-summary.stars` and `ispa.rating-summary.reviews`. Without them the one-star row, and the count when there is one review, show the English text, as for every other key that a page does not translate. React Native with a `vi` locale has both in Vietnamese.
- Updated dependencies [4b0c7ad]
- Updated dependencies [4015219]
- Updated dependencies [7815db0]
- Updated dependencies [9e5d4e2]
- Updated dependencies [69ecada]
- Updated dependencies [101761f]
- Updated dependencies [7925ccb]
- Updated dependencies [54f41c3]
- Updated dependencies [7102414]
- Updated dependencies [7815db0]
- Updated dependencies [d9733e0]
- Updated dependencies [b7e20a9]
- Updated dependencies [82f4fc7]
- Updated dependencies [3fd8e4c]
- Updated dependencies [aa697e1]
- Updated dependencies [5778e33]
  - @ispa-tech/element-core@2026.12.21

## 2026.12.19

### Patch Changes

- Updated dependencies [730634a]
  - @ispa-tech/element-core@2026.12.19

## 2026.12.18

### Patch Changes

- Updated dependencies [b0442b0]
- Updated dependencies [216cda7]
- Updated dependencies [1f60225]
  - @ispa-tech/element-core@2026.12.18

## 2026.12.17

### Patch Changes

- fccdfd0: One height and one radius for every form control.
  
  A control is 32px high by default and 28px when compact (`size="sm"`). Buttons, text fields, selects, pickers, the number and colour inputs, the segmented control, pagination and chips read their height from the same tokens: `--control-h-xs` (24px), `--control-h-sm` (28px), `--control-h` (32px), `--control-h-md` (36px) and `--control-h-lg` (40px). A theme that changes one of them changes every control.
  
  What changes for a page:
  
  - `i-button` without `size` is 32px with 14px text (it was 28px with 12px text). Write `size="sm"` for the compact button.
  - `i-segmented` has a `base` size, 32px, and it is the default (it was `md`, 36px).
  - A chip is 32px with a mouse (28px at `sm`) and keeps 44px (36px at `sm`, with a 44px hit area) on a touch screen.
  - Every control has the `rounded-md` corner, 6px: fields, addons, the cells of the one-time code, the ends of a radio button group and the segmented control.
  - `i-tag` has no margin of its own. Put tags that sit side by side in a container with `gap` (`flex flex-wrap gap-2`).
  - The tokens `--card-radius`, `--card-padding`, `--card-shadow`, `--button-radius`, `--button-h-sm` and `--button-h-md` are gone: nothing read them.
  
  Blade: `x-ispa::button` and `x-ispa::segmented` take the same default size, and `x-ispa::popover` opens on click by default, as the contracts say. The CSS package compiles again: the full number behind a shortened count or statistic shows on focus without a class that looks at another element.
  
  React Native: the generated theme tokens follow the tokens of this release.
- 4839239: Second round of the design review: sizes, danger, numeric columns, message limits and picker drafts.
  
  These behaviours are in the Vue package only. The other platforms keep their current behaviour until the Vue build has been checked on the admin.
  
  What changes for a page:
  
  - Sizes: `i-segmented` takes `xs` (24px) and `lg` (40px) next to `sm`, `base` and `md`, so every sized control has the same five heights. An unknown size is `base`, also on `i-button`.
  - Danger: write `danger` on a button. `variant="danger"` still works and is deprecated; `tone-danger` draws its soft red fill.
  - Tables: a column with `numeric: true` is right aligned and uses tabular figures, header included.
  - Toasts: at most 3 on screen, 2 below 640px. Notifications: at most 5, 3 below 640px. The rest wait in a queue. A message that is already on screen is not shown twice: its item counts the repeats (`×2`). Pass `merge: false` to show it again. An item with a key, an action or a loading state never merges.
  - A button that is loading does not submit its form, whether by a click, by Enter in a field or by `requestSubmit`. A loading `i-toggle-button` ignores a press and says `aria-disabled`.
  - `i-time-range-picker` no longer swaps an end that is before the start. It keeps both times, marks the range and disables OK. Add `auto-swap` for the old behaviour, or `allow-overnight` when the range may pass midnight.
  - Pickers: a choice in the panel is a draft. OK commits it; Escape and a click outside drop it; leaving by Tab commits a complete, valid draft. A date range without a time still commits on the second click, and a preset commits at once.
  - `i-modal` and `i-confirm` stay open and usable when the OK request fails.
  - The drawer opens with the motion tokens (`--transition-duration-slow`, `--ease-smooth`) and does not animate under reduced motion.
  - The tokens `--tile-radius`, `--tile-stripe`, `--tile-padding`, `--tile-shadow`, `--chip-radius` and `--focus-ring` are gone: nothing read them.
  
  React Native: the generated theme tokens follow the tokens of this release.
- Updated dependencies [fccdfd0]
- Updated dependencies [2cec91f]
- Updated dependencies [4839239]
  - @ispa-tech/element-core@2026.12.17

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
