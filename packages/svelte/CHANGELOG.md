# @ispa-tech/element-svelte

## 2026.12.20

### Patch Changes

- 92a5d64: `IActionBar` in React, Svelte and Blade: while it shows, `--ispa-action-bar-offset` on the root element holds its height and gap, so what is fixed to the bottom of the window can stack above it. When it closes with the focus inside, the focus goes back to where it came from.
- 4015219: One Escape closes the layer on top only. A popover, a dropdown or the panel of a picker that is still open under a modal dialog no longer takes the key: the dialog closes first and the panel at the next Escape. A panel inside the dialog still closes before it. In HTML, Svelte and Astro this concerns a popover that opens on hover, on focus or from a script. New in the core package: `isUnderDialog`.
- fddc150: Svelte and Astro: `ITree` takes `empty` and says "No data" when it has no nodes, `ISwitch` takes `textOff`, and the slots `title` and `description` of the Astro `IPopconfirm` reach the page.
- f8e3bec: Rating summary: English says "1 star" and "1 review", not "1 stars" and "1 reviews", as the Vue component already did. The Blade component does the same.
- 2e24114: `ITimeRangePicker` takes `autoSwap` and `allowOvernight`, which work as in `<ispa-picker>`. Without both nothing changes: an end before the start swaps the two without a word.
- Updated dependencies [4b0c7ad]
- Updated dependencies [4015219]
- Updated dependencies [9e5d4e2]
- Updated dependencies [69ecada]
- Updated dependencies [7925ccb]
- Updated dependencies [54f41c3]
- Updated dependencies [7102414]
- Updated dependencies [d9733e0]
- Updated dependencies [b7e20a9]
- Updated dependencies [2353242]
- Updated dependencies [41ad0f9]
- Updated dependencies [77a7af5]
- Updated dependencies [82f4fc7]
- Updated dependencies [c176bbc]
- Updated dependencies [3fd8e4c]
- Updated dependencies [aa697e1]
- Updated dependencies [2e24114]
- Updated dependencies [5778e33]
  - @ispa-tech/element-core@2026.12.20
  - @ispa-tech/element-html@2026.12.20
  - @ispa-tech/element-css@2026.12.20

## 2026.12.19

### Patch Changes

- Updated dependencies [730634a]
  - @ispa-tech/element-core@2026.12.19
  - @ispa-tech/element-css@2026.12.19
  - @ispa-tech/element-html@2026.12.19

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
- e5b5b59: Svelte modal: an `onok` promise that fulfils after the dialog was closed and opened again no longer closes the new dialog.
- 0a9a01c: Svelte modal: a dialog that a script closes and opens again at once stays open. The `close` event of the first close arrived after the reopen and closed the new dialog, and an OK that answered late did the same.
- Updated dependencies [b0442b0]
- Updated dependencies [216cda7]
- Updated dependencies [1f60225]
  - @ispa-tech/element-core@2026.12.18
  - @ispa-tech/element-html@2026.12.18
  - @ispa-tech/element-css@2026.12.18

## 2026.12.17

### Patch Changes

- Updated dependencies [fccdfd0]
- Updated dependencies [2cec91f]
- Updated dependencies [4839239]
  - @ispa-tech/element-core@2026.12.17
  - @ispa-tech/element-css@2026.12.17
  - @ispa-tech/element-html@2026.12.17

## 2026.12.16

### Patch Changes

- Updated dependencies [f266767]
  - @ispa-tech/element-core@2026.12.16
  - @ispa-tech/element-css@2026.12.16
  - @ispa-tech/element-html@2026.12.16

## 2026.12.15

### Patch Changes

- Updated dependencies [0876b42]
  - @ispa-tech/element-core@2026.12.15
  - @ispa-tech/element-css@2026.12.15
  - @ispa-tech/element-html@2026.12.15

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

### Patch Changes

- 61cd48d: `IFormItem`: the label keeps the id that the script gives it. A select or a date picker in the item lost its accessible name as soon as the item changed, for example when a server answered with an error.
- Updated dependencies [d2480d8]
  - @ispa-tech/element-core@2026.12.13
  - @ispa-tech/element-css@2026.12.13
  - @ispa-tech/element-html@2026.12.13

## 2026.12.12

### Minor Changes

- 4b5063a: New package: the components for Svelte 5. They render on the server, bind every value a person can change, and bring their stylesheets to the pages that use them. It has every component of the React package.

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
  - @ispa-tech/element-html@2026.12.12
