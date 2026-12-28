# @ispa-tech/element-react

## 2026.12.19

### Patch Changes

- Updated dependencies [730634a]
  - @ispa-tech/element-core@2026.12.19
  - @ispa-tech/element-css@2026.12.19

## 2026.12.18

### Patch Changes

- f225927: React and Svelte modal: the person cannot close the dialog while OK is saving, as in Vue.
  
  This changes behaviour: while a promise of `onOk` (React) or `onok` (Svelte) is pending, Cancel, the button in the corner, Escape and a press on the dark area are ignored, and the two buttons are disabled. `onCancel`, `onClose` and `oncancel` are not called. They work again when the promise settles, also when it rejects. In Svelte the same holds while `confirmLoading` is on. A page that sets `open` to false itself still closes the dialog. A promise that never settles keeps the dialog open, so give a request a time limit.
  
  A promise of OK that rejects keeps the dialog open and is no longer reported by the browser as an unhandled rejection: the page reports its own error.
- 216cda7: A form is not sent twice while its submit button is loading, on every web platform.
  
  What changes for a page:
  
  - HTML, Svelte, Astro, React and Blade (Alpine): while a submit button of a form is loading (`aria-busy="true"`), the form is not sent through another submit button, the Enter key in a field or `requestSubmit()`, and the page's `submit` handlers do not run. This was so in Vue already. The whole form waits: with "Draft" and "Publish" in one form, "Draft" does not send it while "Publish" is loading. Other forms are not affected, the click that turns loading on still sends the form, and the form can be sent again as soon as loading ends or the button is gone. `form.submit()` raises no event and is not stopped.
  - A page that turns loading on and only later calls `requestSubmit()` itself, for example after a check on the server, turns loading off before that call.
  - Vue: the button uses the same shared code. Any busy submit button of the form now counts, also a plain `<button type="submit" aria-busy="true">` on a page with a submit `i-button`.
  - Core: `guardBusySubmit(node)` is new. It does this for the document or shadow root of `node`, and returns the function that takes it away.
- 1f60225: Small pagination is larger on a touch device, and its arrows no longer drop to a line of their own in Vue.
  
  What changes for a page:
  
  - `size="xs"` (the small pagination, also the one under a table): on a touch device the page buttons and step arrows are 32px instead of 24px, and the page size select and the page field of `simple` are as high. With a mouse nothing changes. This holds for Vue, Blade and the compiled CSS (HTML, React, Svelte, Astro).
  - Vue: on a touch device the simple form is now taken earlier, because the buttons need more room.
  - Vue: previous, the pages and next stay on one line. When the total text does not fit beside them it takes a line of its own.
- Updated dependencies [b0442b0]
- Updated dependencies [216cda7]
- Updated dependencies [1f60225]
  - @ispa-tech/element-core@2026.12.18
  - @ispa-tech/element-css@2026.12.18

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
