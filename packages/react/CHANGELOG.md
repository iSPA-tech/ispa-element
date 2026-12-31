# @ispa-tech/element-react

## 2026.12.28

### Patch Changes

- 6647579: **Date picker, range picker** (Vue, React, Blade): `inputFormats` (`input-formats`) lists other formats that a person may type, such as `D/M/YYYY` in a field that shows `31 Dec 2026`. The field keeps showing `format`. A text that two of the formats read as two different dates is refused, not guessed. Without the prop nothing changes.
- 166c6bc: **React form**: the hook `useIspaForm` holds the typed values of a form, runs the rules or a check of the page, shows the messages at their items, moves the focus to the first one, sends once at a time, places the errors of a server, and resets. A message stays with its row when rows move, and a late answer never lands on a newer value.
- 5cae979: `@ispa-tech/element-react/styled` is a second entry with the same exports, where each component brings its own stylesheets. The page imports `tokens.css` once and gets the styles of the components it uses: 3.6 kB instead of 35 kB (gzip, Vite) for one button, 19 kB instead of 39.6 kB for the React starter. `all.css`, the single files and the main entry stay as they are.
- 1d06d20: Findings from the reference applications:
  
  - **Alert**: `headingLevel` sets the level of the title in the outline of the page, 1 to 6. It stays 3 without it.
  - **Select** (Vue, React, Blade): the list has the name of the field's label. It had the placeholder, such as "No coach" for the field "Coach". A test that finds the field by its label alone may now find the list as well: look for the role `combobox` with that name.
  - **Modal** (React): `destroyOnClose` takes the content away after the dialog has closed, as in Vue.
  - **React and Vue**: `routeLinks(navigate, { base })` makes a click handler for the element around the page. It gives plain clicks on the links that components draw from an `href` to the router of the application, so the page does not load again.
  - **Form item**: the message under a field starts 2px lower in the web packages, and 6px lower in Blade, so the focus ring of the field does not touch it. The height of the item stays the same for a message of one line.
- 8762b6e: **Table**: a table can fit its box. `stack` shows every record as a block of labels and values below a width of the table's own box, and `fold` on a column moves its cell under the row. Every cell is on the page once, so a resize keeps the focus, the selection and the fields of a form. `label` names a value there, and `caption` names the table. Without the new settings nothing changes. In Vue, React and Blade.
- Updated dependencies [eaadda5]
- Updated dependencies [6647579]
- Updated dependencies [1d06d20]
- Updated dependencies [8762b6e]
  - @ispa-tech/element-css@2026.12.28
  - @ispa-tech/element-core@2026.12.28

## 2026.12.27

### Patch Changes

- 43acf51: The month and year buttons in the head of a calendar are named after what they show ("December", "2026"), and so is the grid below them. "Choose a month" and "Choose a year" are their description. In Vue, React, HTML and Blade.
- 269d8c9: A link button and the suggestion of an input keep their readable colour under the pointer and change their underline. In the dark theme the hover colour had a contrast of 3.06:1.
- 5accc35: A tap on a toast or a notification no longer holds it for ever on a touch screen. Only a mouse or a pen over it stops its clock, and the focus as before. In Vue, React and Blade.
- Updated dependencies [e7acc9e]
- Updated dependencies [269d8c9]
- Updated dependencies [5accc35]
  - @ispa-tech/element-core@2026.12.27
  - @ispa-tech/element-css@2026.12.27

## 2026.12.26

### Minor Changes

- af60899: Tree whose children load later: `parentKeys` gives the parent of each checked key that is not loaded. The parent then shows as half checked, and clearing it takes the key away. Without it such a key stays checked, as before: in a tree of permissions, a right that the person cleared with its parent was sent again. `data-unplaced` on the tree, and `unplacedKeys` in the `check` event of Vue and React, now say that such keys are there. In `<ispa-tree>` a hidden input with `data-part="unloaded"` in an item holds such a key. Blade has the prop `parent-keys`, which takes `pluck('parent_id', 'id')`, and its `check` event has the keys that are not loaded also without a `name`.

### Patch Changes

- 73aa87a: `applyTheme` and `readTheme` are exported by the adapter, so the line that applies the stored theme at start-up no longer imports `@ispa-tech/element-core`, which the install commands do not add. With pnpm that import did not resolve. An import from the core package keeps working.
- bf2dda5: **After Back, and in Firefox after a reload, a field no longer shows one value and sends another.** A browser that opens a page again puts the old values into the fields of server HTML and sends no event for it.
  
  - HTML, Astro, Svelte, Blade without `x-model` and React and Vue with only `defaultValue` take the restored value over: the count, the clear button, the track of a slider, the row of a list, the chips and the mark of a strip fit the field again.
  - Vue, React with `value` and Blade with `x-model` write the value of the page back into the field.
  - Blade: a switch, a select, a picker and the others that post through a hidden input start with the value of the server, shown and sent.
  - Nothing of this happens on a page that is opened in the ordinary way, nor for a control that the browser did not change: a value whose option or limit comes later stays, and controls of the page inside a group are left alone.
  - No `input` or `change` is raised for it, so a filter that submits on change does not submit after Back.
  - Blade: a text or a number that was typed before the scripts had started is counted and can be cleared. The text of an input, a password too, no longer stands a second time in the markup.
- e373e1a: An Enter or Escape that only ends a word of an input method (Vietnamese Telex, pinyin) no longer acts on the page, also in Safari, which sends that key after the word has ended. Until now it could choose an option, add a tag, take a suggestion, save an edited text, confirm a dialog, search, change the page of a pagination, or close a list, a picker, a popover, a tooltip or a dialog. Astro gets this through `element-html`, Blade through `element-alpine` and its input.
- e373e1a: While an input method composes (Vietnamese Telex, pinyin), a select, an auto-complete and a cascader no longer ask the page at each step. The text shows and filters the listed options, and `search` (`onSearch` in React) comes when the word is finished, or when the text has stayed the same for 400 ms. Each text comes once. So a phone keyboard that composes every word still brings results to a person who stops and looks. An answer to the text before that arrives in between is not taken with Enter. The value of an auto-complete still follows each step. In Vue the text of an input or a textarea is no longer lost when the person leaves the field in the middle of a word and the browser does not end the composition first (Chromium does).
- 82c2c93: The npm page of each package links to the documentation and to the issue tracker.
- e373e1a: A name is found and compared by its letters and not by how their marks are stored. "Đặng" finds a name that is stored with its marks apart (NFD), in the select, the auto-complete and the cascader of Vue and Blade. `confirmText` accepts the same name in the other form, `optionsFor` takes a text that the server gave back in another form, and the character count of the Svelte and Astro input and textarea counts such a letter once. The text itself is passed on as it was typed.
- Updated dependencies [bf2dda5]
- Updated dependencies [e373e1a]
- Updated dependencies [e373e1a]
- Updated dependencies [82c2c93]
- Updated dependencies [af60899]
- Updated dependencies [e373e1a]
  - @ispa-tech/element-core@2026.12.26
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
- 4d41bc3: `confirm` takes `afterClose`, with the meaning it has in Vue: it is called once after the dialog has closed and has given the focus back, whatever closed it.
- 5502c60: IInputNumber: a form that is submitted while the person is still in the field settles the number first, as on Enter and on leaving the field, so the page's state and the form data have the number that the field shows. Before, `requestSubmit()` in a script sent the last number in range while the field still showed another text. The submit goes on when the page has shown the number, or after one second when the page does not take it. Where several fields are read at a submit, it waits for each of them.
- 2d88db8: `ISelect` can search on a server: `onSearch` reports the typed text, `filterOption={false}` leaves the filter to the server, and `optionsFor` names the text that `options` answer, so that the result of an older search cannot be chosen. A chosen value keeps its label when a later answer does not hold it. Without these props the field works as before.
- fc18394: `ITable` goes back to page 1 when the sorting changes, as in Vue. Where the page controls the page number, the table reports page 1 with `onChange` and `pagination.onChange`, and does not change it by itself.
- 4fc8d1f: A theme chosen in one tab is shown in the other open tabs of the site. A switch that follows the system no longer stores its own `system` over the choice made in another tab. `element-core` has a new function `showTheme`, which shows a theme and stores nothing.
- dd2df98: The messages of the toast (`IToast` in Vue and React, `x-ispa::toast` in Blade) are in a landmark while there are any: a region named "Messages" ("Thông báo" in Vietnamese). Before, their buttons were outside every landmark. The announcements are as before.
- Updated dependencies [e0963e2]
- Updated dependencies [a1c14a7]
- Updated dependencies [63d9a90]
- Updated dependencies [63d9a90]
- Updated dependencies [2d88db8]
- Updated dependencies [2d88db8]
- Updated dependencies [4fc8d1f]
  - @ispa-tech/element-core@2026.12.25
  - @ispa-tech/element-css@2026.12.25

## 2026.12.24

### Minor Changes

- 8a177dc: A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.
  
  Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.
- 74c7794: Pagination: `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page. `ITable` takes it in its `pagination`. The defaults do not change: `item` in Vue, `page` in React, Svelte, React Native and Flutter (`IPaginationKeep`). `element-core` exports the rule as `pageAfterResize`.

### Patch Changes

- b6d5652: The pickers read the month names that they write: with `format="D MMM YYYY"` a typed `16 jan 2026` is a date, in the locale of the field and in any case. Before, every typed text in such a format was refused. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- 9a32955: React has the confirm dialog: put one `<IConfirm />` near the root and call `confirm({ title: 'Delete this post?', okType: 'danger', onOk: () => remove(id) })` from anywhere. OK is busy while the promise of `onOk` runs, a rejection keeps the dialog open, and `confirmText` asks for a text first. The styles are in `@ispa-tech/element-css/confirm.css`. `element.css` of `element-html` contains them too.
- 30e4593: Modal: `okType` draws OK as `primary` (as before), `danger` (filled red) or `default` (plain). A dialog that deletes something no longer needs its own `footer` for a red button.
- 01f4b0e: A date or time that is typed into `IDatePicker`, `IRangePicker`, `ITimePicker` or `ITimeRangePicker` keeps the part of the value that the format does not show: the year of `D MMM` or `DD/MM`, the day of a time. Before, today's took its place, so `6 May` typed over a date in 2024 became a date of this year. Without a value it is still today's.
- 2fbf148: Table: a column takes `sortOrder` (`ascend`, `descend` or `null`), so that the page keeps the order, and `defaultSortOrder` for the order at the start. With `sortOrder` a press on a header calls `onChange` with the next order and changes nothing by itself. A table without the two works as before.
- 34cf6a0: React has the theme switch: `<IThemeSwitch />` for light, dark and system, and `variant="toggle"` for one button. The choice is kept in the browser and shared by every switch on the page. The styles are in `@ispa-tech/element-css/theme-switch.css`. `element.css` of `element-html` contains them too.
- de4df31: React has the toast: put one `<IToast />` near the root and call `message.success('Saved')`, `error`, `warning`, `info` or `loading` from anywhere, with the same arguments, keys, counting and Undo button as in Vue. While a modal dialog is open the messages show over it and can be used. The styles are in `@ispa-tech/element-css/toast.css`. `element.css` of `element-html` contains them too.
- a6a2b7d: The documentation shows how a React page checks a form with `validateValue` of `@ispa-tech/element-core`: on blur, on submit with the focus on the first error, and with an error from the server.
- Updated dependencies [8a177dc]
- Updated dependencies [06bb236]
- Updated dependencies [74c7794]
- Updated dependencies [9a32955]
- Updated dependencies [34cf6a0]
- Updated dependencies [de4df31]
  - @ispa-tech/element-core@2026.12.24
  - @ispa-tech/element-css@2026.12.24

## 2026.12.23

### Patch Changes

- 9c70532: The drawer keeps the end of its header free for the close button. What `extra` holds, and a long title, lay under the button before: the last action of `extra` could not be pressed. A drawer with a short title and no `extra` looks the same. Markup copied into an HTML page needs no change.
- 3b0249b: The checkboxes of a selectable `ITable` are centred on the text of their row, as in Vue.
- ae4c5b9: Table: each row checkbox is named with its row, as `Select row: Pear`. Before, every row checkbox was named "Select row", so a screen reader could not tell them apart. The name is the text of the first column that has a `dataIndex`, the rule the contract states and Vue follows. A test that finds a row checkbox by the exact name "Select row" needs the new name.
- 265d1a4: A stat tile draws the currency sign on the side the locale writes it, as in Vue: `$187,268` and no longer `187,268 $`. A negative amount reads `-$187,268` in every adapter; Vue wrote `$-187,268`.
- Updated dependencies [9c70532]
- Updated dependencies [265d1a4]
  - @ispa-tech/element-css@2026.12.23
  - @ispa-tech/element-core@2026.12.23

## 2026.12.22

First stable release under the shared CalVer number; no change since 2026.12.21.

## 2026.12.21

### Patch Changes

- 92a5d64: `IActionBar` in React, Svelte and Blade: while it shows, `--ispa-action-bar-offset` on the root element holds its height and gap, so what is fixed to the bottom of the window can stack above it. When it closes with the focus inside, the focus goes back to where it came from.
- 4b0c7ad: On a development server, `IButton` now says in the console when it gets a `variant` or a `size` it does not know: which value, what is drawn instead, and the supported values. Each wrong value is said once. The button looks as it did before. Test runs (`NODE_ENV=test`), production builds and pages without a bundler stay silent, and no prop type changed.
- 4015219: One Escape closes the layer on top only. A popover, a dropdown or the panel of a picker that is still open under a modal dialog no longer takes the key: the dialog closes first and the panel at the next Escape. A panel inside the dialog still closes before it. In HTML, Svelte and Astro this concerns a popover that opens on hover, on focus or from a script. New in the core package: `isUnderDialog`.
- 6183c3a: `IDatePicker` and `ITimePicker`: Escape drops the text that was typed, as the Vue pickers and the contract do. Before, the field kept it and committed it when the focus left.
- 7815db0: A dialog that was opened with the mouse gives the focus back to the button that was pressed in Safari too, where a press does not give a button the focus: it used to end on the page, and the next Tab started from the top. The same holds in every browser for a click that a script sends. When the last press was with a pointer, the button shows no focus ring. The lightbox and the command palette of Alpine and Blade now follow the same rules as the other dialogs when their opener is gone or cannot take the focus. New in the core: `invoker(dialog?)`, the control that opens a dialog now, and `enterStack(dialog)`, which keeps the dialogs under this one inert for a dialog that does not use `keepFocus`.
- 9e5d4e2: A dialog opened from an item of a dropdown, or from a button in a popover or a popconfirm, gives the focus back to the trigger of that panel when the panel has closed meanwhile. The focus used to be lost. This holds for every modal, drawer, lightbox and confirm, also in Svelte, Astro and Blade. New in the core: `ownPanel(panel, trigger)`.
- 69ecada: One rule says where the focus goes after a dialog: to the control that opened it, else to the button of the menu or panel that control was in, else the same for the dialog under it. A dialog that a script opened over another one while nothing had the focus, and in plain HTML a dialog that opens in the task in which the one under it closes, no longer leave the focus on the body. An action bar, an alert and a banner that close with the focus inside follow the same rule: when the control that had the focus before is loading, disabled or hidden, the focus waits beside it and moves on to it. This also holds in Svelte, Astro and Blade.
- 101761f: While the focus waits on an area around a control that cannot take it after a dialog closed, no focus ring is drawn around that whole area. The next Tab shows one on a control.
- 7925ccb: A dialog that closes while the button that opened it cannot take the focus (its area starts to load, it is disabled, or it is taken off the page) no longer leaves the focus on the body. The focus waits on the nearest element around the button, which carries `tabindex="-1"` for that time, and goes on to the button as soon as it can take the focus, unless the person has moved on. When the button is gone for good the focus stays there, so Tab goes on from that place. This holds for every modal, drawer, lightbox and confirm, also in Svelte, Astro and Blade.
- 54f41c3: Under Windows forced colours (high contrast), buttons, text fields, textareas, selects and dialogs keep their edges. A disabled
  button or field is drawn in `GrayText`, an invalid field has a thicker edge, a link button has the colour of a link, the spinner of
  a busy button keeps its gap, and the list of a select shows its edge, the row of the keyboard and a disabled row. Nothing changes
  outside forced colours.
  
  New in the core package: `BUTTON_FORCED` and `BUTTON_FORCED_LINK`, the classes of these edges.
- 7102414: Windows forced colours (high contrast): checkbox, radio, switch, slider, line progress, tabs and segmented keep their states visible. Chosen, on and filled parts use the system highlight colour, disabled parts use the system grey, and controls that were drawn with shadows get a border. Nothing changes in normal colours.
- 7815db0: With dialogs over one another (modal, drawer, confirm, lightbox, command palette), each one under the top one now has the `inert` attribute until it is on top again. In Safari the Tab key could walk into the modal underneath and Enter could press its OK, and a dialog that closed in the middle of a stack could take the focus out of the one on top. An `inert` that the page has set before the dialog came under another one is kept; one that the page sets while the dialog is already under another one is taken away when the dialog is on top again. This also holds in Blade. A test that uses Playwright to press something inside a dialog that is written inside the markup of another one has to press with `page.mouse`: Playwright takes everything inside an inert element for inert, and the browser does not.
- b7e20a9: React: `ITree` takes `empty` and says "No data" when it has no nodes. `ITimeRangePicker` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair and says why. Without either prop the two still swap without a word.
  
  A tree whose nodes arrive later shows "No data" until they do. Pass `empty` for what should show meanwhile (`empty=""` for nothing), and move a message of the page's own for an empty tree into it, or the page shows two.
- de5ba94: `IDatePicker`, `ITimePicker`, `IRangePicker` and `ITimeRangePicker` take a `ref`: it gives the first field, so a form can move the focus to it.
  
  The four are now `forwardRef` components, so `typeof IDatePicker` is `'object'` and no longer `'function'`. Code that calls one of them as a function, or checks for a function, has to render it as an element instead.
- 875bb2f: `IPopconfirm` with `danger`: the focus starts on Cancel, so a second Enter does not delete, as the contract says and as the Vue component does. It started on OK. After a rejected `onConfirm` the focus goes back to the answer the panel started on.
- 4245292: `IPopconfirm`: when the promise of `onConfirm` rejects, the panel stays open, OK stops being busy and the focus goes back to the answer the panel started on (OK, or Cancel for a destructive question), so the person can try again, as the contract says and as the Vue component does. It used to close. The same holds when `onConfirm` throws without returning a promise. An answer that comes after the panel was closed no longer closes a panel that was opened again.
- 77a7af5: `IRangePicker`: a new range typed over an old one keeps both dates, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old date took the place of the typed one. The first date now waits in its field for the second one; Escape in the open panel drops it, and leaving the control commits the pair in order.
- f8e3bec: Rating summary: English says "1 star" and "1 review", not "1 stars" and "1 reviews", as the Vue component already did. The Blade component does the same.
  
  The two texts have keys of their own: `ispa.rating-summary.star` (`{n} star`) and `ispa.rating-summary.review` (`{count} review`). A page that gives its own texts should add both, beside `ispa.rating-summary.stars` and `ispa.rating-summary.reviews`. Without them the one-star row, and the count when there is one review, show the English text, as for every other key that a page does not translate. React Native with a `vi` locale has both in Vietnamese.
- 82f4fc7: A disabled React `ISelect` looks disabled: the sunken fill, the faint text, the calm edge and the `not-allowed` cursor, as in Vue and Blade, and its box carries `aria-disabled` as in Vue. It kept the look of an enabled field.
- 3fd8e4c: A modal, drawer, lightbox or Vue confirm over another one: when both close in one update, or the lower one closes first, the focus goes back to the control of the page that opened the lower one, in any order of the markup. It used to be lost. The focus also goes back when the page removes an open dialog instead of closing it. New in the core: `keepFocus(dialog)`.
- aa697e1: A loading switch keeps the keyboard focus and is announced as busy; it no longer carries the `disabled` attribute. It has `aria-disabled="true"` and `aria-busy="true"`, as a loading button has, looks the same, and no press toggles it. A page that styles or looks up `[disabled]` on a loading switch must use `[aria-busy="true"]`. What a form sends is unchanged: a named switch sends its current value while it is loading, and nothing when it is disabled. The Blade switch changes the same way.
- b7eabf9: `ITimeRangePicker` with `autoSwap` no longer says "Swapped" after the value is cleared, by the clear button, by emptying both fields or by the page.
- 24baa04: `ITimeRangePicker`: a new range typed over an old one keeps both times, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old time took the place of the typed one. The first time now waits in its field for the second one; leaving the control commits the pair in order, or refuses it with `autoSwap={false}`. In `ITimeRangePicker` and `IRangePicker`, Escape in the open panel now drops the typed text and a waiting or refused end; the text came back and was committed when the field was left.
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
  - @ispa-tech/element-css@2026.12.21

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
