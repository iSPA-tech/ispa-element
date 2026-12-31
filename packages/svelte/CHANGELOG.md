# @ispa-tech/element-svelte

## 2026.12.28

### Patch Changes

- 1d06d20: Findings from the reference applications:
  
  - **Alert**: `headingLevel` sets the level of the title in the outline of the page, 1 to 6. It stays 3 without it.
  - **Select** (Vue, React, Blade): the list has the name of the field's label. It had the placeholder, such as "No coach" for the field "Coach". A test that finds the field by its label alone may now find the list as well: look for the role `combobox` with that name.
  - **Modal** (React): `destroyOnClose` takes the content away after the dialog has closed, as in Vue.
  - **React and Vue**: `routeLinks(navigate, { base })` makes a click handler for the element around the page. It gives plain clicks on the links that components draw from an `href` to the router of the application, so the page does not load again.
  - **Form item**: the message under a field starts 2px lower in the web packages, and 6px lower in Blade, so the focus ring of the field does not touch it. The height of the item stays the same for a message of one line.
- Updated dependencies [eaadda5]
- Updated dependencies [0615612]
- Updated dependencies [6647579]
- Updated dependencies [1d06d20]
- Updated dependencies [8762b6e]
  - @ispa-tech/element-css@2026.12.28
  - @ispa-tech/element-html@2026.12.28
  - @ispa-tech/element-core@2026.12.28

## 2026.12.27

### Patch Changes

- Updated dependencies [e7acc9e]
- Updated dependencies [43acf51]
- Updated dependencies [269d8c9]
- Updated dependencies [5accc35]
  - @ispa-tech/element-core@2026.12.27
  - @ispa-tech/element-html@2026.12.27
  - @ispa-tech/element-css@2026.12.27

## 2026.12.26

### Minor Changes

- af60899: Tree whose children load later: `parentKeys` gives the parent of each checked key that is not loaded. The parent then shows as half checked, and clearing it takes the key away. Without it such a key stays checked, as before: in a tree of permissions, a right that the person cleared with its parent was sent again. `data-unplaced` on the tree, and `unplacedKeys` in the `check` event of Vue and React, now say that such keys are there. In `<ispa-tree>` a hidden input with `data-part="unloaded"` in an item holds such a key. Blade has the prop `parent-keys`, which takes `pluck('parent_id', 'id')`, and its `check` event has the keys that are not loaded also without a `name`.

### Patch Changes

- bf2dda5: **After Back, and in Firefox after a reload, a field no longer shows one value and sends another.** A browser that opens a page again puts the old values into the fields of server HTML and sends no event for it.
  
  - HTML, Astro, Svelte, Blade without `x-model` and React and Vue with only `defaultValue` take the restored value over: the count, the clear button, the track of a slider, the row of a list, the chips and the mark of a strip fit the field again.
  - Vue, React with `value` and Blade with `x-model` write the value of the page back into the field.
  - Blade: a switch, a select, a picker and the others that post through a hidden input start with the value of the server, shown and sent.
  - Nothing of this happens on a page that is opened in the ordinary way, nor for a control that the browser did not change: a value whose option or limit comes later stays, and controls of the page inside a group are left alone.
  - No `input` or `change` is raised for it, so a filter that submits on change does not submit after Back.
  - Blade: a text or a number that was typed before the scripts had started is counted and can be cleared. The text of an input, a password too, no longer stands a second time in the markup.
- bf2dda5: A tree draws its rows again when its form is reset. Before, the boxes went back and the rows, the half-checked parents and the marks still showed what the person had chosen.
- e373e1a: An Enter or Escape that only ends a word of an input method (Vietnamese Telex, pinyin) no longer acts on the page, also in Safari, which sends that key after the word has ended. Until now it could choose an option, add a tag, take a suggestion, save an edited text, confirm a dialog, search, change the page of a pagination, or close a list, a picker, a popover, a tooltip or a dialog. Astro gets this through `element-html`, Blade through `element-alpine` and its input.
- 82c2c93: The npm page of each package links to the documentation and to the issue tracker.
- af60899: Tree: the Astro component sends a checked key whose node is not in `items`. Before, it was left out, so saving the form took it away. `<ispa-tree>` draws its boxes again after a reset of the form.
- e373e1a: A name is found and compared by its letters and not by how their marks are stored. "Đặng" finds a name that is stored with its marks apart (NFD), in the select, the auto-complete and the cascader of Vue and Blade. `confirmText` accepts the same name in the other form, `optionsFor` takes a text that the server gave back in another form, and the character count of the Svelte and Astro input and textarea counts such a letter once. The text itself is passed on as it was typed.
- Updated dependencies [bf2dda5]
- Updated dependencies [bf2dda5]
- Updated dependencies [e373e1a]
- Updated dependencies [e373e1a]
- Updated dependencies [82c2c93]
- Updated dependencies [af60899]
- Updated dependencies [af60899]
- Updated dependencies [e373e1a]
  - @ispa-tech/element-core@2026.12.26
  - @ispa-tech/element-html@2026.12.26
  - @ispa-tech/element-css@2026.12.26

## 2026.12.25

### Minor Changes

- 63d9a90: **React, HTML, Astro, Svelte, Alpine and Blade: text that a date or time picker cannot take stays in the field with the reason, and the form does not send the old value in its place.** Before, the field went back to the last accepted value without a word, so `31/02/2027` followed by Save sent the date from before. Vue has done this since 2026.12.24.
  
  - Text that does not fit `format`, a day that does not exist, a blocked day, one end of a pair without the other, and with the swap off an end before the start are refused. The input is marked invalid, the reason is under it and is its custom validity, and the submit is stopped, also with `novalidate`. In HTML, Astro, Svelte, Alpine and Blade the old value is not in the form data either.
  - A choice in the open panel that **OK** has not confirmed is sent by a press on Save, by Enter and by a submit from a script. Half a pair stops the submit. Escape drops it. **Migration:** a press on the empty page used to drop the choice and now takes it, as leaving the field does; a Cancel button of the page has to write the old value back.
  - For a page that sends without a form, the reason comes with `onTextError` (React), `ontexterror` (Svelte), the event `ispa:text-error` of the tag (HTML, Astro) or `text-error` (Alpine, Blade), and an empty string when it ends. Save only while it is empty.
  - Escape in the closed field brings the accepted value back. A new day for the end of a range with a time keeps the time of that end in HTML, Astro and Svelte. A reset of the form brings the first value of a Blade picker back.
  
  Not stopped: a button with `formnovalidate`, and `form.submit()` in a script.
  
  Blade: text from `old()` that is no date stays in the field and stops the next submit, where it was posted as an empty value. Views of the four pickers that a site has published keep working but show no message: publish them again. The new texts are `datepicker.blocked`, `datepicker.invalid`, `datepicker.choose`, `rangepicker.incomplete`, `timepicker.invalid` and `timepicker.incomplete`, in English and Vietnamese. Plain HTML pages have the same keys with the prefix `ispa.`.

### Patch Changes

- e0963e2: Tree and ChipGroup in Vue, React, Svelte and React Native: a checked key whose node or option is not loaded yet stays in the value. Before, ticking any other box of a tree with `loadData`, or any chip of a group with several values, took it away without a word. A native form posts such a value of a ChipGroup with a `name` as well, and of the Svelte tree.
  
  This changes what you save when a key no longer exists: it has no box, so the person cannot take it away, and it is sent back at each save. If your server refuses unknown keys, drop them when everything is loaded: `checked = checked.filter((key) => allKeys.has(key))`.
- a1c14a7: **The date and time pickers no longer send a value that nobody chose.**
  
  - A day that `disabledDate` blocks is refused by **OK** and by Enter in the other field too. The panel opens on today, so **OK** could take a blocked today. HTML, Astro and Svelte refuse a day outside `min` and `max` in the same way, chosen or typed, also with `novalidate` and for a quarter or a year.
  - An end of a range that the page disabled keeps its value. It was swapped with an earlier typed end, and cleared by a new start. A pair in the wrong order is now refused with "The end is before the start".
  - React: `requestSubmit()` straight after a choice, from an effect, a transition or a handler that sets the state later, waits until the page has rendered the new value.
  - A time without a date (`02:30`) is sent as it is written on the day of a clock change too. Alpine and Blade sent 03:30.
  - `DD/MM/YYYY` takes the day on which the clocks change at midnight, as in Beirut, Cairo and Santiago. It was refused as a day that does not exist.
  - HTML, Astro and Svelte: a pair of times that the page wrote in the wrong order is marked and sent, as in the other packages. It was left out of the form without a word.
  - A change to another window while a choice is being made no longer reads the field as left.
  - A press on Save that waits for the page to render the new value is no longer lost: the browser ignored the second submit while it was still handling the press.
- Updated dependencies [e0963e2]
- Updated dependencies [a1c14a7]
- Updated dependencies [63d9a90]
- Updated dependencies [63d9a90]
- Updated dependencies [2d88db8]
- Updated dependencies [2d88db8]
- Updated dependencies [4fc8d1f]
  - @ispa-tech/element-core@2026.12.25
  - @ispa-tech/element-html@2026.12.25
  - @ispa-tech/element-css@2026.12.25

## 2026.12.24

### Minor Changes

- 8a177dc: A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.
  
  Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.
- 74c7794: Pagination: `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page. `ITable` takes it in its `pagination`. The defaults do not change: `item` in Vue, `page` in React, Svelte, React Native and Flutter (`IPaginationKeep`). `element-core` exports the rule as `pageAfterResize`.

### Patch Changes

- Updated dependencies [8a177dc]
- Updated dependencies [06bb236]
- Updated dependencies [c9e513e]
- Updated dependencies [74c7794]
- Updated dependencies [b6d5652]
- Updated dependencies [9a32955]
- Updated dependencies [34cf6a0]
- Updated dependencies [de4df31]
  - @ispa-tech/element-core@2026.12.24
  - @ispa-tech/element-css@2026.12.24
  - @ispa-tech/element-html@2026.12.24

## 2026.12.23

### Patch Changes

- 9c70532: The drawer keeps the end of its header free for the close button. What `extra` holds, and a long title, lay under the button before: the last action of `extra` could not be pressed. A drawer with a short title and no `extra` looks the same. Markup copied into an HTML page needs no change.
- 265d1a4: A stat tile draws the currency sign on the side the locale writes it, as in Vue: `$187,268` and no longer `187,268 $`. A negative amount reads `-$187,268` in every adapter; Vue wrote `$-187,268`.
- Updated dependencies [9c70532]
- Updated dependencies [265d1a4]
  - @ispa-tech/element-css@2026.12.23
  - @ispa-tech/element-core@2026.12.23
  - @ispa-tech/element-html@2026.12.23

## 2026.12.22

### Patch Changes

- 7b8b9ec: Documentation corrections. The Vue README has the install command. The Svelte and Astro READMEs no longer say that their props have the names of the React package, and name the differences of the table, the form item and the modal. The button contract says which adapters draw an unknown variant as `gray` and which as `default`.

## 2026.12.21

### Patch Changes

- 92a5d64: `IActionBar` in React, Svelte and Blade: while it shows, `--ispa-action-bar-offset` on the root element holds its height and gap, so what is fixed to the bottom of the window can stack above it. When it closes with the focus inside, the focus goes back to where it came from.
- 5393389: The open panel of a date or time picker (`<ispa-picker>`) no longer takes Escape while a modal dialog lies over it: the dialog closes first and the panel at the next Escape.
- 4015219: One Escape closes the layer on top only. A popover, a dropdown or the panel of a picker that is still open under a modal dialog no longer takes the key: the dialog closes first and the panel at the next Escape. A panel inside the dialog still closes before it. In HTML, Svelte and Astro this concerns a popover that opens on hover, on focus or from a script. New in the core package: `isUnderDialog`.
- 7815db0: A dialog that was opened with the mouse gives the focus back to the button that was pressed in Safari too, where a press does not give a button the focus: it used to end on the page, and the next Tab started from the top. The same holds in every browser for a click that a script sends. When the last press was with a pointer, the button shows no focus ring. The lightbox and the command palette of Alpine and Blade now follow the same rules as the other dialogs when their opener is gone or cannot take the focus. New in the core: `invoker(dialog?)`, the control that opens a dialog now, and `enterStack(dialog)`, which keeps the dialogs under this one inert for a dialog that does not use `keepFocus`.
- 101761f: While the focus waits on an area around a control that cannot take it after a dialog closed, no focus ring is drawn around that whole area. The next Tab shows one on a control.
- 7815db0: With dialogs over one another (modal, drawer, confirm, lightbox, command palette), each one under the top one now has the `inert` attribute until it is on top again. In Safari the Tab key could walk into the modal underneath and Enter could press its OK, and a dialog that closed in the middle of a stack could take the focus out of the one on top. An `inert` that the page has set before the dialog came under another one is kept; one that the page sets while the dialog is already under another one is taken away when the dialog is on top again. This also holds in Blade. A test that uses Playwright to press something inside a dialog that is written inside the markup of another one has to press with `page.mouse`: Playwright takes everything inside an inert element for inert, and the browser does not.
- fddc150: Svelte and Astro: `ITree` takes `empty` and says "No data" when it has no nodes, `ISwitch` takes `textOff`, and the slots `title` and `description` of the Astro `IPopconfirm` reach the page.
  
  A tree whose nodes arrive later shows "No data" until they do. In Svelte pass `empty` for what should show meanwhile (`empty=""` for nothing), in Astro fill the slot `empty`. Move a message of the page's own for an empty tree there, or the page shows two.
- f8e3bec: Rating summary: English says "1 star" and "1 review", not "1 stars" and "1 reviews", as the Vue component already did. The Blade component does the same.
  
  The two texts have keys of their own: `ispa.rating-summary.star` (`{n} star`) and `ispa.rating-summary.review` (`{count} review`). A page that gives its own texts should add both, beside `ispa.rating-summary.stars` and `ispa.rating-summary.reviews`. Without them the one-star row, and the count when there is one review, show the English text, as for every other key that a page does not translate. React Native with a `vi` locale has both in Vietnamese.
- 2e24114: `ITimeRangePicker` takes `autoSwap` and `allowOvernight`, which work as in `<ispa-picker>`. Without both nothing changes: an end before the start swaps the two without a word.
- 66c7fd6: A time range with `autoSwap` false posts neither end while its fields show a pair that is refused. Before, the form sent the earlier pair and the server could not tell. This holds for `ispaTimePicker` (and `<x-ispa::time-range-picker>` of Blade), where the two hidden inputs are disabled for that time, and for `<ispa-picker>` (and `ITimeRangePicker` of Svelte and Astro), where the two native inputs lose their `name` for that time. A server that takes a missing field as "unchanged" should require both.
- Updated dependencies [4b0c7ad]
- Updated dependencies [5393389]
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
- Updated dependencies [3544d7f]
- Updated dependencies [2353242]
- Updated dependencies [41ad0f9]
- Updated dependencies [77a7af5]
- Updated dependencies [82f4fc7]
- Updated dependencies [c176bbc]
- Updated dependencies [3fd8e4c]
- Updated dependencies [aa697e1]
- Updated dependencies [2e24114]
- Updated dependencies [66c7fd6]
- Updated dependencies [5778e33]
  - @ispa-tech/element-core@2026.12.21
  - @ispa-tech/element-html@2026.12.21
  - @ispa-tech/element-css@2026.12.21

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
