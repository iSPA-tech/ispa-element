# @ispa-tech/element-alpine

## 2026.12.28

### Patch Changes

- 865338f: Blade: with the Tailwind setup of the README, 21 classes that stand in PHP files did not reach the CSS of the application. The days of a date picker stood in one column, and a field in the state of a warning had no edge. The package now lists these classes among its views, which the two `@source` lines already read, and a test builds the documented setup. An extra `@source` line for `element-blade/src` does no harm and can go.
- 01f8daa: **Blade form**: `$ispaErrors(errors, { sent })` shows the errors of a Laravel 422 answer at their form items when a page sends the form with a script. It moves the focus to the first one, takes a message away when its field changes, and gives back what it could not show. The errors after a redirect work as before.
- 83d62ea: **Blade select**: `remote` takes its options from a server, for lists that are too long for a page. It searches while a person types, adds further pages at the end of the list, keeps the label of a chosen value in an edit form and after a refused request, and says when a request failed. It reads the answer of a Laravel paginator as it is; `remote-map` names other keys.
- eaadda5: Blade: the components work under a Content Security Policy without `'unsafe-eval'`, with the official build `@alpinejs/csp`. The views no longer write `JSON.parse(…)`, arrow functions or assignments to elements in their expressions; the logic of the input, textarea, tag, avatar, announcement pill, indeterminate checkbox and page size changer is in `@ispa-tech/element-alpine`. Update the Composer package and `@ispa-tech/element-alpine` together, as always: the new views need the new script. `\IspaTech\Element\Blade\Js::from($value)` writes a PHP value into an expression that this build can read. `packages/blade/docs/csp.md` has the policy and the limits.
- 0615612: Blade: a radio and a checkbox keep their focus ring next to `@tailwindcss/forms`, which Laravel Breeze installs. HTML: `<ispa-form>` shows a message that the page set with `setCustomValidity`, also on a field with `data-message`, and a pagination button with `aria-disabled="true"` does nothing.
- 6647579: **Date picker, range picker** (Vue, React, Blade): `inputFormats` (`input-formats`) lists other formats that a person may type, such as `D/M/YYYY` in a field that shows `31 Dec 2026`. The field keeps showing `format`. A text that two of the formats read as two different dates is refused, not guessed. Without the prop nothing changes.
- 1d06d20: Findings from the reference applications:
  
  - **Alert**: `headingLevel` sets the level of the title in the outline of the page, 1 to 6. It stays 3 without it.
  - **Select** (Vue, React, Blade): the list has the name of the field's label. It had the placeholder, such as "No coach" for the field "Coach". A test that finds the field by its label alone may now find the list as well: look for the role `combobox` with that name.
  - **Modal** (React): `destroyOnClose` takes the content away after the dialog has closed, as in Vue.
  - **React and Vue**: `routeLinks(navigate, { base })` makes a click handler for the element around the page. It gives plain clicks on the links that components draw from an `href` to the router of the application, so the page does not load again.
  - **Form item**: the message under a field starts 2px lower in the web packages, and 6px lower in Blade, so the focus ring of the field does not touch it. The height of the item stays the same for a message of one line.
- Updated dependencies [6647579]
- Updated dependencies [1d06d20]
- Updated dependencies [8762b6e]
  - @ispa-tech/element-core@2026.12.28

## 2026.12.27

### Patch Changes

- af4e115: Blade: markup in the `help` slot of a `form-item` is drawn as markup. It came out as text with its tags. A `help` prop is escaped as before. The guide for forms has samples for an error under another name, a switch that saves at once, a message after a redirect, a date that cannot be read, and Cancel while a form is on its way.
- 845becb: Blade: a chosen radio, checkbox and switch, bars, dots, status icons and the lines of tabs and steps use the `mark` colours, as the other packages do. In the dark theme they stand out from a card now (a chosen radio had 2.5:1, below the 3:1 that is needed). The light theme looks the same.
- 647f671: Blade: a listener of the page under the name that a component uses itself no longer replaces the component's own. `<x-ispa::modal x-on:ispa-dialog-open.window="...">` did not open, with no error. Both listeners now run, each once. The same holds for `drawer`, `toggle-button`, `input`, `textarea`, `checkbox`, `chip-group`, `rate`, `otp-input`, `theme-switch`, `toast`, `back-to-top`, `share-button`, `float-button`, `editable-text`, `action-bar`, `save-status` and `command-palette`, and for `x-init` on `checkbox`, `command-palette` and `announcement-pill`.
- e7acc9e: **Vue: a click on Cancel is no longer lost when the focus was in a field that is not valid.** Leaving the field showed its message, the message moved the button down, and the release missed it. This happened where the space between the items is smaller than the message: with `space-y-*` on the page, two messages at once, an error summary, or the inline layout. The rules still run at the blur; the message, the state and the summary are drawn when the press is over. The suggestion line of an email `input` (Vue and Blade) waits in the same way.
- 43acf51: The month and year buttons in the head of a calendar are named after what they show ("December", "2026"), and so is the grid below them. "Choose a month" and "Choose a year" are their description. In Vue, React, HTML and Blade.
- 1ccaad8: `x-ispa-confirm` also takes an object with the options of `$ispaConfirm`: `x-ispa-confirm.danger="{ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete' }"`. A string works as before. A `confirmText` that is a number no longer stops the dialog from opening.
- ba865ec: Blade: a modal or drawer that the server renders open again after a refused form moves the focus to the first refused field (`aria-invalid`), not to the first field. An element with `autofocus` still wins.
- 269d8c9: A link button and the suggestion of an input keep their readable colour under the pointer and change their underline. In the dark theme the hover colour had a contrast of 3.06:1.
- 5accc35: A tap on a toast or a notification no longer holds it for ever on a touch screen. Only a mouse or a pen over it stops its clock, and the focus as before. In Vue, React and Blade.
- Updated dependencies [e7acc9e]
- Updated dependencies [269d8c9]
- Updated dependencies [5accc35]
  - @ispa-tech/element-core@2026.12.27

## 2026.12.26

### Minor Changes

- af60899: Tree whose children load later: `parentKeys` gives the parent of each checked key that is not loaded. The parent then shows as half checked, and clearing it takes the key away. Without it such a key stays checked, as before: in a tree of permissions, a right that the person cleared with its parent was sent again. `data-unplaced` on the tree, and `unplacedKeys` in the `check` event of Vue and React, now say that such keys are there. In `<ispa-tree>` a hidden input with `data-part="unloaded"` in an item holds such a key. Blade has the prop `parent-keys`, which takes `pluck('parent_id', 'id')`, and its `check` event has the keys that are not loaded also without a `name`.

### Patch Changes

- bf2dda5: `ispaOtp` and `ispaPasswordStrength` follow a reset of their form: the code that is held and posted is the one of the boxes, and the strength is that of the field.
- 4e36f8f: `$ispaConfirm({ danger: true })` and `x-ispa-confirm.danger` start with the focus on Cancel, as `confirm` in Vue and React and `popconfirm` do. Before, the focus was on OK, so Enter confirmed the destructive action. A test or script that presses Enter to confirm has to press OK.
- bb1caf8: Blade table: `data-source` takes a Laravel paginator. Its items are the rows; a `LengthAwarePaginator` also gives the total, the page size, the current page and the page name when `pagination` does not. A `Paginator` or `CursorPaginator` has no total, so no page numbers are drawn. Before, a paginator drew ten empty rows and no error.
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
- 7fdd30f: Table with fixed columns (Vue, Blade): a control that gets the focus no longer stays behind a fixed column (WCAG 2.4.11). Your own `scroll-padding` for this is not needed any more.
- e373e1a: A name is found and compared by its letters and not by how their marks are stored. "Đặng" finds a name that is stored with its marks apart (NFD), in the select, the auto-complete and the cascader of Vue and Blade. `confirmText` accepts the same name in the other form, `optionsFor` takes a text that the server gave back in another form, and the character count of the Svelte and Astro input and textarea counts such a letter once. The text itself is passed on as it was typed.
- Updated dependencies [bf2dda5]
- Updated dependencies [e373e1a]
- Updated dependencies [e373e1a]
- Updated dependencies [82c2c93]
- Updated dependencies [af60899]
- Updated dependencies [e373e1a]
  - @ispa-tech/element-core@2026.12.26

## 2026.12.25

### Minor Changes

- ab862bc: Blade upload with an `action`: a form that is sent while a file still goes up is refused, with the reason under the list, until the upload ends or the file is removed. Before, the form went without the file and nothing said so. A button with `formnovalidate` still sends it. A published copy of the language files needs the new text `upload.wait`. With `:show-upload-list="false"` a button beside the reason cancels the uploads (text `upload.cancel`). An upload in a closed panel or a tab that is not shown opens it. A published copy of the upload view has no line and no button: there the reason shows where its alert region is.
- 63d9a90: **React, HTML, Astro, Svelte, Alpine and Blade: text that a date or time picker cannot take stays in the field with the reason, and the form does not send the old value in its place.** Before, the field went back to the last accepted value without a word, so `31/02/2027` followed by Save sent the date from before. Vue has done this since 2026.12.24.
  
  - Text that does not fit `format`, a day that does not exist, a blocked day, one end of a pair without the other, and with the swap off an end before the start are refused. The input is marked invalid, the reason is under it and is its custom validity, and the submit is stopped, also with `novalidate`. In HTML, Astro, Svelte, Alpine and Blade the old value is not in the form data either.
  - A choice in the open panel that **OK** has not confirmed is sent by a press on Save, by Enter and by a submit from a script. Half a pair stops the submit. Escape drops it. **Migration:** a press on the empty page used to drop the choice and now takes it, as leaving the field does; a Cancel button of the page has to write the old value back.
  - For a page that sends without a form, the reason comes with `onTextError` (React), `ontexterror` (Svelte), the event `ispa:text-error` of the tag (HTML, Astro) or `text-error` (Alpine, Blade), and an empty string when it ends. Save only while it is empty.
  - Escape in the closed field brings the accepted value back. A new day for the end of a range with a time keeps the time of that end in HTML, Astro and Svelte. A reset of the form brings the first value of a Blade picker back.
  
  Not stopped: a button with `formnovalidate`, and `form.submit()` in a script.
  
  Blade: text from `old()` that is no date stays in the field and stops the next submit, where it was posted as an empty value. Views of the four pickers that a site has published keep working but show no message: publish them again. The new texts are `datepicker.blocked`, `datepicker.invalid`, `datepicker.choose`, `rangepicker.incomplete`, `timepicker.invalid` and `timepicker.incomplete`, in English and Vietnamese. Plain HTML pages have the same keys with the prefix `ispa.`.

### Patch Changes

- 59f9cfb: Blade: `opener` on `<x-ispa::modal>` and `<x-ispa::drawer>` names the control that gets the focus when a dialog closes that no press opened, as after a reload with `open`.
- 32daf2d: Blade: a reset of a form now puts every control back. Before, the date, time and range pickers showed their first value after a reset and still sent the one chosen before it; the select, switch, cascader, tree and sortable list kept their changed value. A value that came from `x-model` comes back too, where the number, slider, auto-complete, date and time fields went empty or to the value of the markup. A `reset` handler of the page goes first: what it writes to a bound value stays. It has to differ from what the value was; to clear a form whatever it holds, use a button that is no reset. A switch that is loading keeps its value.
- 1336732: Blade: `<x-ispa::form send-once>` lets the first submit pass and stops the next ones until the page is replaced: a double click, Enter after a click, another submit button, `requestSubmit()`. The pressed button keeps its name and value, and a submit that was refused or prevented does not hold the form. `send-once="5000"` opens it again after that time; `ispa-send-wait` with a promise holds a form that the page sends itself. A form opens again when a `beforeunload` question keeps the page. It is off by default and does not replace a check on the server.
- 428cd89: Blade tree with `load-url` and `name`: a checked key whose node is not loaded yet is posted with the form. Before, it was left out, so saving the form took it away. An empty `tree-data` posts the checked keys as well. Update the Composer package and the script of this package together: with an older script those keys are left out as before.
- 3e60203: Blade upload: a reset of the form brings the list back to the files the server gave. Before, the list still showed the chosen files while the browser had emptied the field, so they were shown and not sent.
- a1c14a7: **The date and time pickers no longer send a value that nobody chose.**
  
  - A day that `disabledDate` blocks is refused by **OK** and by Enter in the other field too. The panel opens on today, so **OK** could take a blocked today. HTML, Astro and Svelte refuse a day outside `min` and `max` in the same way, chosen or typed, also with `novalidate` and for a quarter or a year.
  - An end of a range that the page disabled keeps its value. It was swapped with an earlier typed end, and cleared by a new start. A pair in the wrong order is now refused with "The end is before the start".
  - React: `requestSubmit()` straight after a choice, from an effect, a transition or a handler that sets the state later, waits until the page has rendered the new value.
  - A time without a date (`02:30`) is sent as it is written on the day of a clock change too. Alpine and Blade sent 03:30.
  - `DD/MM/YYYY` takes the day on which the clocks change at midnight, as in Beirut, Cairo and Santiago. It was refused as a day that does not exist.
  - HTML, Astro and Svelte: a pair of times that the page wrote in the wrong order is marked and sent, as in the other packages. It was left out of the form without a word.
  - A change to another window while a choice is being made no longer reads the field as left.
  - A press on Save that waits for the page to render the new value is no longer lost: the browser ignored the second submit while it was still handling the press.
- 7e0f77c: A select with `mode="tags"` no longer loses a tag that was typed and not entered. The text becomes a tag when the person leaves the field, with Tab or with a press elsewhere, and in a submit that leaves the focus in the field. Blade gets this through `element-alpine`.
  
  This changes what leaving the field does: before, the text was dropped without a word. Escape drops it, as before. A tag that is chosen already is not added twice, and the name of a disabled option is still dropped. In `mode="multiple"` the text is only a search and is dropped as before.
- 4fc8d1f: A theme chosen in one tab is shown in the other open tabs of the site. A switch that follows the system no longer stores its own `system` over the choice made in another tab. `element-core` has a new function `showTheme`, which shows a theme and stores nothing.
- Updated dependencies [e0963e2]
- Updated dependencies [a1c14a7]
- Updated dependencies [63d9a90]
- Updated dependencies [63d9a90]
- Updated dependencies [2d88db8]
- Updated dependencies [2d88db8]
- Updated dependencies [4fc8d1f]
  - @ispa-tech/element-core@2026.12.25

## 2026.12.24

### Patch Changes

- c9e513e: A date or time that is typed keeps the part of the value that the format does not show: the year of `D MMM` or `DD/MM`, the day of a time. Before, today's took its place, so `6 May` typed over a date in 2024 became a date of this year. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- b6d5652: The pickers read the month names that they write: with `format="D MMM YYYY"` a typed `16 jan 2026` is a date, in the locale of the field and in any case. Before, every typed text in such a format was refused. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- Updated dependencies [8a177dc]
- Updated dependencies [06bb236]
- Updated dependencies [74c7794]
- Updated dependencies [9a32955]
- Updated dependencies [34cf6a0]
- Updated dependencies [de4df31]
  - @ispa-tech/element-core@2026.12.24

## 2026.12.23

### Patch Changes

- Updated dependencies [9c70532]
- Updated dependencies [265d1a4]
  - @ispa-tech/element-core@2026.12.23

## 2026.12.22

First stable release under the shared CalVer number; no change since 2026.12.21.

## 2026.12.21

### Patch Changes

- 92a5d64: `IActionBar` in React, Svelte and Blade: while it shows, `--ispa-action-bar-offset` on the root element holds its height and gap, so what is fixed to the bottom of the window can stack above it. When it closes with the focus inside, the focus goes back to where it came from.
- 7c9568e: `dist/classes.txt` now also lists `hidden`, `motion-reduce:hidden`, `cursor-not-allowed` and `text-ink-faint`, which the plugin adds to the markup of a select, a table, a ticker and a tree. A site that uses the plugin without the Blade package and did not write these names itself missed their styles.
- 7815db0: A dialog that was opened with the mouse gives the focus back to the button that was pressed in Safari too, where a press does not give a button the focus: it used to end on the page, and the next Tab started from the top. The same holds in every browser for a click that a script sends. When the last press was with a pointer, the button shows no focus ring. The lightbox and the command palette of Alpine and Blade now follow the same rules as the other dialogs when their opener is gone or cannot take the focus. New in the core: `invoker(dialog?)`, the control that opens a dialog now, and `enterStack(dialog)`, which keeps the dialogs under this one inert for a dialog that does not use `keepFocus`.
- 9e5d4e2: A dialog opened from an item of a dropdown, or from a button in a popover or a popconfirm, gives the focus back to the trigger of that panel when the panel has closed meanwhile. The focus used to be lost. This holds for every modal, drawer, lightbox and confirm, also in Svelte, Astro and Blade. New in the core: `ownPanel(panel, trigger)`.
- 69ecada: One rule says where the focus goes after a dialog: to the control that opened it, else to the button of the menu or panel that control was in, else the same for the dialog under it. A dialog that a script opened over another one while nothing had the focus, and in plain HTML a dialog that opens in the task in which the one under it closes, no longer leave the focus on the body. An action bar, an alert and a banner that close with the focus inside follow the same rule: when the control that had the focus before is loading, disabled or hidden, the focus waits beside it and moves on to it. This also holds in Svelte, Astro and Blade.
- 101761f: While the focus waits on an area around a control that cannot take it after a dialog closed, no focus ring is drawn around that whole area. The next Tab shows one on a control.
- 7925ccb: A dialog that closes while the button that opened it cannot take the focus (its area starts to load, it is disabled, or it is taken off the page) no longer leaves the focus on the body. The focus waits on the nearest element around the button, which carries `tabindex="-1"` for that time, and goes on to the button as soon as it can take the focus, unless the person has moved on. When the button is gone for good the focus stays there, so Tab goes on from that place. This holds for every modal, drawer, lightbox and confirm, also in Svelte, Astro and Blade.
- 7815db0: With dialogs over one another (modal, drawer, confirm, lightbox, command palette), each one under the top one now has the `inert` attribute until it is on top again. In Safari the Tab key could walk into the modal underneath and Enter could press its OK, and a dialog that closed in the middle of a stack could take the focus out of the one on top. An `inert` that the page has set before the dialog came under another one is kept; one that the page sets while the dialog is already under another one is taken away when the dialog is on top again. This also holds in Blade. A test that uses Playwright to press something inside a dialog that is written inside the markup of another one has to press with `page.mouse`: Playwright takes everything inside an inert element for inert, and the browser does not.
- a99a3da: `ispaTimePicker` with `range` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair, marks the end and posts neither end until the two are in order. Without either option the two still swap without a word.
  
  The Blade package (`ispa-tech/element-blade`), which has no changelog of its own, changes with it:
  
  - `<x-ispa::tree>` without nodes says "No data"; the slot `empty` replaces the text. A page that had its own message beside the tree shows two until it moves the message into the slot. A tree that loads its nodes later shows the text until they arrive.
  - `<x-ispa::icon>` takes `label`, which names an icon that has no text beside it.
  - `<x-ispa::embed :youtube-poster="false">` does not load the picture of the video from i.ytimg.com.
  - New keys in the language files: `tree.empty`, `timepicker.next_day`, `timepicker.swapped`, `timepicker.end_before_start`, `rating_summary.review` and `rating_summary.star`. A page that published these files should add them.
- 2e4ec3c: `ispaPopconfirm` takes `danger`: the focus then starts on Cancel, so a second Enter does not delete, as the contract says. `<x-ispa::popconfirm ok-type="danger">` of the Blade package passes it. Both started on OK.
- e1f9746: `ispaPopconfirm`, and so `<x-ispa::popconfirm>`: a panel that was closed while OK was busy and opened again starts ready. Its buttons stayed disabled until the earlier promise settled, and that late answer ended the wait of the new panel.
- 96a1224: `ispaPopconfirm`, and so `<x-ispa::popconfirm>` of the Blade package: when a promise given to `$event.detail.wait()` rejects, the panel stays open and the focus goes back to the answer the panel started on (OK, or Cancel for a destructive question), so the person can try again, as the contract says. It used to close. The form is still sent only when the promise fulfils.
- 77a7af5: The range picker (`ispaDatePicker` with `range`, used by the Blade component): a new range typed over an old one keeps both dates, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old date took the place of the typed one. The first date now waits in its field for the second one; Escape in the open panel drops it, and leaving the control commits the pair in order.
- fc2cabd: A dialog or `$ispaConfirm` over another dialog: when both close at once, or the lower one closes first, the focus goes back to the control of the page that opened the lower one. It also goes back when an open dialog is removed from the page.
- 66c7fd6: A time range with `autoSwap` false posts neither end while its fields show a pair that is refused. Before, the form sent the earlier pair and the server could not tell. This holds for `ispaTimePicker` (and `<x-ispa::time-range-picker>` of Blade), where the two hidden inputs are disabled for that time, and for `<ispa-picker>` (and `ITimeRangePicker` of Svelte and Astro), where the two native inputs lose their `name` for that time. A server that takes a missing field as "unchanged" should require both.
- 54598f0: The time range picker (`ispaTimePicker` with `range`, used by the Blade component): a new range typed over an old one keeps both times, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old time took the place of the typed one. The first time now waits in its field for the second one; Escape in the open panel drops it, also a pair refused with `autoSwap: false`, and leaving the control commits the pair in order.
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

- 57718a0: Blade (Alpine) modal: OK can wait for a promise. A listener of `ispa-ok` calls `event.detail.wait(promise)`: OK is busy and cannot be pressed twice, and Cancel, the button in the corner, Escape and the dark area are ignored until the promise settles. When it fulfils the dialog closes, or the form of `ok-form` is sent; when it rejects the dialog stays open and OK can be pressed again. Without `wait` nothing changes.
  
  This changes behaviour: a modal rendered with `confirm-loading` can no longer be closed with Cancel, the button in the corner, Escape or the dark area while OK is busy, as in Vue.
- 18ae4df: Blade (Alpine) popconfirm on a submit button: the form is not sent when a promise given to `event.detail.wait()` rejects, or when the panel was closed while it waited. It was sent in both cases.
- 216cda7: A form is not sent twice while its submit button is loading, on every web platform.
  
  What changes for a page:
  
  - HTML, Svelte, Astro, React and Blade (Alpine): while a submit button of a form is loading (`aria-busy="true"`), the form is not sent through another submit button, the Enter key in a field or `requestSubmit()`, and the page's `submit` handlers do not run. This was so in Vue already. The whole form waits: with "Draft" and "Publish" in one form, "Draft" does not send it while "Publish" is loading. Other forms are not affected, the click that turns loading on still sends the form, and the form can be sent again as soon as loading ends or the button is gone. `form.submit()` raises no event and is not stopped.
  - A page that turns loading on and only later calls `requestSubmit()` itself, for example after a check on the server, turns loading off before that call.
  - Vue: the button uses the same shared code. Any busy submit button of the form now counts, also a plain `<button type="submit" aria-busy="true">` on a page with a submit `i-button`.
  - Core: `guardBusySubmit(node)` is new. It does this for the document or shadow root of `node`, and returns the function that takes it away.
- Updated dependencies [b0442b0]
- Updated dependencies [216cda7]
- Updated dependencies [1f60225]
  - @ispa-tech/element-core@2026.12.18

## 2026.12.17

### Patch Changes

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

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

### Patch Changes

- Updated dependencies [d2480d8]
  - @ispa-tech/element-core@2026.12.13

## 2026.12.12

### Patch Changes

- 7d80a5b: `element-core` is marked free of side effects, so a bundle holds only the parts it uses. The Alpine script for static pages is 17 KB smaller.
- Updated dependencies [b71a052]
- Updated dependencies [94d7a0c]
- Updated dependencies [7d80a5b]
- Updated dependencies [3f00311]
- Updated dependencies [f3f8635]
- Updated dependencies [971b4af]
- Updated dependencies [621ab27]
- Updated dependencies [c1fada4]
- Updated dependencies [10c5f46]
  - @ispa-tech/element-core@2026.12.12

## 2026.12.11

### Patch Changes

- 6a77ff3: Button: a loading button keeps the keyboard focus. It has `aria-disabled` and `aria-busy` and no longer the native `disabled` attribute; it still ignores presses, follows no link and submits no form. A test that looks for `disabled` on a loading button should look for `aria-disabled` or `aria-busy`. In Blade the Alpine plugin stops the presses, so update both together.
- 7400f85: Fixes from the review of the data and navigation components, the same in Vue, Alpine and Blade.
  
  - Timeline progress follows a scrolling panel, new items and a change of the motion setting.
  - Tree: a click on a parent leaves disabled nodes as they are. A field in a node or in a sortable table header keeps its own keys.
  - Pricing toggle keeps the choice itself when `v-model` is left out. Plan compare and rating summary read numeric text.
  - Table: records without a key field get a unique key, and a table inside a table works on its own.
  - Pagination shows the last page for a page past the end. Stat tile shows no trend without a value.
  - Tabs, collapse and segmented compare keys as text; an unknown tab key shows the first enabled tab.
  - Badge: `variant` wins over `type`. Button: an `href` makes it a link.
  - Addresses and colours from data are checked before they are written to the page.
  - Blade: numbers round as in the browser, ids differ between responses, list props take a Collection, and the page size select of a table works beside `pageSize`.
- 3ab545b: Forms and choice controls, after the component review.
  
  - Rules: a validator may answer with its return value (it never settled before), and one that returns what its callback returns no
    longer always passes. Built-in messages name the field by its label and can be translated (`ispa.form.email`,
    `ispa.form.string-min` and so on; `RULE_MESSAGES` in the core).
  - Form item: the message describes every control, and controls that a label cannot name take the label of the item. Switch, slider,
    rate, chip group and upload report change and blur, so a message leaves once the field is fixed. A failed submit, a label and an
    error summary link can focus a switch or an upload button. A disabled form disables slider, rate and drop zone.
  - Slider: an arrow from a maximum off the step grid no longer skips a step; very small steps work.
  - Upload: a drop respects `multiple`, a Blob from `beforeUpload` keeps the file name, unsafe addresses are not linked, and without an
    action the native input posts the files the list shows, dropped ones included.
  - Blade: a switch with a `name` posts its value; boxes in the slot of a checkbox group post a list without `model-value`; checkboxes,
    checkbox groups and chip groups keep their value when another form of the page failed (`x-ispa::form` posts a hidden `_ispa_fields[]` input for this).
- 5043b0d: Select, auto-complete and the text inputs after the component review (the Blade package has the same fixes):
  
  - Select and auto-complete: Enter that chooses an option no longer submits the form around the field.
  - Select: the chosen labels are read by screen readers, Backspace or Delete clears a closed single select with `allowClear`, and the clear button shows on touch screens. An option with the value `''` can be the chosen one.
  - Select in Vue: a list whose options arrive after opening is placed beside the field, and the active option stays when the page passes a new `options` array.
  - Select in Blade: a multiple select that the person emptied stays empty after a failed request. `x-ispa::form` posts the marker `_ispa_fields[]` for this.
  - Input number: a value the page resets while the field has the focus no longer comes back, and very small numbers with `precision` no longer become NaN.
  - Textarea: `autoSize` keeps its height on every key press. In Blade a first line break is kept.
  - Input: the password button is a tab stop with one fixed name. A render during an input method's composition keeps the text.
  - Select and the text inputs in Vue: the message of the form item describes the field for screen readers, and a select in a disabled form cannot be opened.
- c7d6e1c: Fixes from the review of the media, content and time components: the carousel reports only positions it can reach, a
  ticker fed after mount loops, a failed image retries a new `src`, a sortable list can be reordered by pressing handles,
  and reduced motion no longer spins endless animations. The Blade views carry the same fixes.
- 049d277: Overlays and messages, after a review. The Blade views of the same components change with them.
  
  - Modal, drawer and confirm stay open when the page says so, however often Escape is pressed, and always release the page scroll. A dialog the browser closed is asked about and shown again if it must stay.
  - Escape closes one layer at a time: a popconfirm or a tooltip inside a modal (Vue), a lightbox or a command palette over a modal (Alpine) no longer takes the modal with it.
  - Toasts and notifications raised while a dialog is open appear above it and can be used. Several raised together are all announced, and the pointer and the focus hold a message independently. In Vue the hosts `i-toast` and `i-notification` are now rendered in a `Teleport`.
  - Escape closes a banner only when the focus is inside it, so closing a dialog no longer stores a dismissal.
  - Menu items without a `key` work with the keyboard and report `item_<position>`.
  - The command palette keeps the active result in view, and in Blade a press on the dark area closes it, as in Vue.
  - A tooltip keeps the focus when the control it wraps becomes disabled or loading, and back.
  - Addresses that run code are dropped from command palette, menu and lightbox links.
  - Smaller fixes: focus after a popconfirm, popover and spin; modifier clicks on lightbox thumbnails; a one-word `x-ispa-confirm`; two confirms that wait at once; the page's own message in a bulk action bar (Alpine); `model-value` false on a Blade banner; app locales such as `vi_VN` in the save status.
- d07694d: Pickers after the component review (the Blade package has the same fixes):
  
  - Date, range, time and time range picker: Tab and Shift+Tab move between the stops of the panel, so OK, Now, the presets and the header buttons are reachable from the keyboard. The panel closes when the focus would leave it.
  - Range and time range picker can be typed field by field. Text typed while the panel is open is no longer lost in Alpine. The end can be chosen before the start.
  - A typed time that does not exist (`10:75`) is refused. A week shows the year it belongs to (new token `GGGG`).
  - Calendar: "+N more" opens the rest of the day, and an event address that runs code is not a link.
  - Cascader: a disabled option disables everything under it. Enter checks a branch with `multiple`, Backspace or Delete clears a single value, and paths that are not loaded stay in the value.
  - OTP input: `complete` fires again for the same code after the page cleared it. Color input: a pasted colour with spaces is read, black can be picked from empty, and Alpine reports one `change` for each pick.
- Updated dependencies [7400f85]
- Updated dependencies [3ab545b]
- Updated dependencies [5043b0d]
- Updated dependencies [c7d6e1c]
- Updated dependencies [049d277]
- Updated dependencies [d07694d]
  - @ispa-tech/element-core@2026.12.11

## 2026.12.10

### Patch Changes

- fa31056: Fixed: the sliding line under the chosen tab of `tabs` (expressive layer) now matches the tab at every display scale. It was a 1px line stretched to the tab's width, and the browser rounds that 1px to whole screen pixels, so the line came out about 20% short at 125% display scale and about 34% long at 150%. The line now has the tab's real width and the scale only plays the change, as in `segmented`. The Blade `tabs` view changes with it: update the Alpine package and the Blade package together.

## 2026.12.9

### Patch Changes

- 7b349a9: Fixed: turning on reduced motion while a page is open now stops automatic movement at once. Before, the carousel autoplay and the rotation of `banner`, `tabs` autoplay and the `text-effect` keyword read the OS setting only when they started, so they kept moving. `createRotator` and `createCarousel` now read the setting at every step: while reduced motion is on they hold still, and they continue when it is turned off. The pause the person chose is kept. CSS loops (ticker, logo marquee) already followed the setting live.
- Updated dependencies [7b349a9]
  - @ispa-tech/element-core@2026.12.9

## 2026.12.8

### Minor Changes

- dbb8fb2: The ticker (`i-ticker`, `<x-ispa::ticker>`) now moves at a steady pace: the new `speed` prop (pixels a second, default 60) sets how long one loop lasts from the measured width of the line, so a line of twenty items no longer runs three times faster than a line of three. `duration` now defaults to 0 and, when set above 0, replaces that measure. Core gains `marqueeSeconds(copyWidth, speed)`. Fixed: the `duration` of the ticker and of `i-logo-marquee` had no effect and every loop took 40s, because the tokens resolved `--animate-marquee` once on `:root`; it now sits in an `@theme inline` block and is read on the track.
- a96b7d6: `i-upload` (and `ispaUpload` behind `<x-ispa::upload>`) now raises `reject` with the files that `accept` turned away, from a drop or from the file dialog, so the page can tell the person why nothing was added: the Vue component emits `reject(files)` and Alpine dispatches `reject` with `{ files }` on the root. Before, those files were dropped with no word. `acceptsFile` in core now reads `*` and `*/*` as every file, as the file input does, instead of turning every file away.

### Patch Changes

- Updated dependencies [dbb8fb2]
- Updated dependencies [a96b7d6]
  - @ispa-tech/element-core@2026.12.8

## 2026.12.7

### Minor Changes

- c880d63: New `i-calendar` (and `<x-ispa::calendar>` with `ispaCalendar` in `ispa-tech/element-blade`): a month view of events. The grid always has six rows, so moving to another month never changes its height. A cell shows at most `maxEvents` titles, then "+N more"; below `md` the cells show dots and a list of the days with events sits under the grid, so a phone reads the month with no tap. An event with an `end` shows on every day it covers; on a day, all-day events come first, then by time, then by title. With `selectable` the dates are buttons with one tab stop: arrows move by a day or a week, Home and End go to the start or end of the week, PageUp and PageDown change the month, Enter and Space select. In Blade, previous, next and today are plain links that keep the other query parameters and set `?month=YYYY-MM`, so the month works with no script; `calendar-select` and `calendar-month` are raised as DOM events. Core gains `calendarMonthGrid`, `shiftCalendarMonth`, `eventsByDay`, `eventTime` and `todayKey`; the PHP class `IspaTech\Element\Blade\CalendarMonth` reads the same shared fixture.
- c1df2f5: Add `color-input`: a colour field with a native swatch, a hex box that reads `#abc`, `abc` and `#AbCdEf`, optional preset swatches (a radio group) and an optional WCAG contrast line. Core exports `parseHex`, `contrastRatio` and `passesAA`; the Blade view has a PHP twin (`Color`) that reads the same fixture.

### Patch Changes

- Updated dependencies [c880d63]
- Updated dependencies [c1df2f5]
  - @ispa-tech/element-core@2026.12.7

## 2026.12.6

First stable release under the shared CalVer number; no change since 2026.12.5.

## 2026.12.5

### Minor Changes

- 4eeb957: New `i-app-download` (and `<x-ispa::app-download>`, `ispaAppDownload` in `ispa-tech/element-blade`): the App Store and Google Play links of a mobile app as plain text buttons, with no store artwork (a site may put its own badge in the `ios` and `android` slots). Both links start with the same neutral look; once script has read the visitor's platform, only the colours of the matching store link change, so nothing moves. `qr` adds a QR code with a caption from the `md` breakpoint up, by CSS alone. Core gains `detectPlatform()`.
- 7655864: New `i-embed` (and `<x-ispa::embed>`, `ispaEmbed` in `ispa-tech/element-blade`): a video, a map or any `https:` page in a frame that keeps its box. A video or a map shows a poster (a neutral panel for a map) and one button first, and loads nothing from the third party until the visitor presses it; the frame then takes the same box and the focus. Without JavaScript the button is a link to the original address. Every frame has a `title`, falling back to the provider string. Core gains `parseEmbed` (YouTube watch, short, live, shorts and embed addresses, Vimeo page addresses, Google Maps embed addresses), `embedFrameSrc`, `youtubePoster` and `mapSearchLink`; Blade has the same reading in `IspaTech\Element\Blade\Embed`.
- 1af3e8d: `i-input-number` and `<x-ispa::input-number>` take `look="stepper"`: a minus button, the field and a plus button in one bordered row. The buttons are square, always visible and disabled at `min` and `max`; the text is centred and whole numbers (`precision` 0) open the numeric keypad. The row is 144px wide by default and fills a 320px column with `class="w-full"` at every size. Keyboard, clamping on leaving the field and `controls="false"` are unchanged, and the default look renders exactly as before. In Blade the buttons keep their room until Alpine starts them.
- d1b1201: Options of `i-select` and `<x-ispa::select>` take `description` (a second line) and `avatar` (an image URL, or an empty string for initials). In the list an option is a 48px row with a 24px round picture, the label and the description muted under it; the highlighted option is read as "label, description". The chosen value shows the label only, a tag in `multiple` and `tags` mode also shows a 16px avatar, and the default search also matches the label and the description, so typing a username finds the person. The Blade combobox (search, several values, tags) takes the same keys; its native single `<select>` shows the label only. Options without these keys render exactly as before.
- 8240a35: New `i-sortable-list` (and `<x-ispa::sortable-list>` with `<x-ispa::sortable-list.item>`, `ispaSortableList` in `ispa-tech/element-blade`): a list the visitor reorders with a handle. From the keyboard, Space or Enter on a handle picks the item up, the arrows, Home and End move it, Space or Enter drops it, Escape puts it back and Tab drops it and moves on; the focus stays on the handle and a live region announces every step. A pointer drag uses pointer capture and `touch-action: none`, with no auto-scroll. `update:modelValue` and `change` fire once, on the drop. In Blade the hidden `name[]` inputs move with the rows, so a plain form post sends the new order. Core gains `moveItem`, the `sortableKeys` reducer, `pointerTarget`, `slideOffset` and `startPointerSort`.
- 7df555d: New `i-ticker` (and `<x-ispa::ticker>`, `ispaTicker` in `ispa-tech/element-blade`): one line of short news items, with an optional leading chip, that scrolls slowly and replaces the obsolete `<marquee>` of a top bar. A pause button is always shown while the loop runs; the pointer over the line, focus on a link and a hidden tab pause it as well. The server HTML holds the first copy only; the script adds the second (`aria-hidden`, `inert`) and starts the loop. Under reduced motion, or with `autoplay` off, there is no loop and the line scrolls sideways by hand. Core gains `watchDocumentHidden`.
- 9a66761: New `i-toggle-button` (and `<x-ispa::toggle-button>`, `ispaToggleButton` in `ispa-tech/element-blade`): a like, save or favourite button that stays pressed or not. It is a real button with `aria-pressed` and a name that never changes; the icon (`heart`, `bookmark` or `star`) fills when pressed, and an optional `count` keeps its width. While `loading` is on, presses are ignored, the button is `aria-busy` and keeps the focus, so the page can run its save and revert on a failure. Under the expressive preset the icon pops and six dots fly outward when the button is switched on. Tokens gain the `toggle-pop` and `toggle-burst` animations.

### Patch Changes

- Updated dependencies [9e51d84]
- Updated dependencies [4eeb957]
- Updated dependencies [7655864]
- Updated dependencies [8240a35]
- Updated dependencies [7df555d]
  - @ispa-tech/element-core@2026.12.5

## 2026.12.4

### Minor Changes

- a1d7c0c: `i-banner` and `<x-ispa::banner>` take `messages` (plain-text strings) and `interval`: two or more messages turn over one at a time, with previous, pause and next buttons. Rotation waits while the pointer is over the banner, while the focus is inside it and while the page is in the background, and never runs under reduced motion (then previous and next still work). Only the current message is visible and read; there is no live region while it rotates by itself, and a change made with the buttons is announced politely once. New strings `ispa.banner.pause`, `.play`, `.previous` and `.next`. A banner without `messages` is unchanged.
- b4f2532: `i-button` and `<x-ispa::button>` take `done`: a check icon takes the place of the icon (or the spinner), the button gets `data-state="done"` and the success tone of its variant, the label stays, and a visually hidden "Done" is added after it. `done-for` (milliseconds) makes the button ask to clear it with `update:done` (Vue) or clear itself with the new `ispaButtonDone` script (Blade: `x-on:click="show()"`). Passing `done` or `done-for` reserves a fixed icon slot, so the width is the same when idle, loading and done; without them the button renders exactly as before. The check grows in under the expressive motion preset (new `--animate-icon-pop` token). New string `ispa.button.done`.
- c091b58: `i-checkbox-group` and `<x-ispa::checkbox-group>` take `look="chip"`: each option is a pill, and a chosen pill fills with the primary colour and shows a tick. The native checkboxes stay in the page, hidden from the eye only, so labels, forms and the keyboard are unchanged. New `max` prop limits the choice: once that many are chosen the unchecked boxes are disabled and a polite live text says why. In Blade the new `ispaCheckboxGroup` script does the locking. New string `ispa.checkbox-group.max`.
- 69f5076: New `i-editable-text` (and `<x-ispa::editable-text>`, `ispaEditableText` in `ispa-tech/element-blade`): text that turns into a field when the visitor presses its pencil. Enter saves, Escape cancels and returns the focus to the pencil, and leaving the field saves only a changed text. An empty text is refused with a message, an unchanged one closes without a save. A save that takes time reports back with `done()`; `done('message')` keeps the field open with the typed text and shows the error, and never puts the old text back. Core gains `editOutcome`.
- a481a31: New `i-float-button` (and `<x-ispa::float-button>`, `ispaFloatButton` in `ispa-tech/element-blade`): round buttons fixed to the bottom corner for a call, a chat or an email, alone or behind one main button that opens them (`aria-expanded`, Escape, a press outside). The stack keeps clear of the device's safe area. It sets `--ispa-float-offset-end` or `--ispa-float-offset-start` on the page's root element, and `back-to-top` on the same side now sits above the stack instead of over it; without a float button nothing changes. Core gains `watchFloatOffset`.
- ce4021e: New `i-network-status` (and `<x-ispa::network-status>`, `ispaNetworkStatus` in `ispa-tech/element-blade`): a small bar that says when the connection is lost and, for 3 seconds, when it is back. It shows nothing while the page is online, and its `role="status"` element is already in the page so the first change is spoken. Core gains `watchNetwork` and `networkNotice`.
- 0ac1d1f: New `i-read-more` (and `<x-ispa::read-more>`, `ispaReadMore` in `ispa-tech/element-blade`): a block of text cut to a number of lines, with a button that shows the rest and takes it back. The button exists only when the text is really cut off, and it is added or removed when the box is resized or the web fonts load. Its row is reserved until the first measurement, and without JavaScript the Blade view shows the whole text. Core gains `isClamped` and `watchClamp`.
- 6c38039: New `i-share-button` (and `<x-ispa::share-button>`, `ispaShareButton` in `ispa-tech/element-blade`): opens the share sheet of the device where the browser has the Web Share API (a closed sheet is silent), and otherwise a small menu of plain share links for Facebook, X, LinkedIn and email plus a copy-link item. The menu is a `<details>` in the server HTML, so the links work without JavaScript; it closes on Escape, on a press outside and when the focus leaves, and the arrow keys move between the items. Core gains `shareTargets`, `canNativeShare` and `nativeShare`.

### Patch Changes

- Updated dependencies [69f5076]
- Updated dependencies [a481a31]
- Updated dependencies [ce4021e]
- Updated dependencies [0ac1d1f]
- Updated dependencies [6c38039]
- Updated dependencies [c047807]
  - @ispa-tech/element-core@2026.12.4

## 2026.12.3

### Minor Changes

- 7125b02: New `i-code-block` (and `<x-ispa::code-block>`, `ispaCodeBlock` in `ispa-tech/element-blade`): a block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn). The panels share one grid cell, so the block keeps the height of the tallest and nothing below moves when the tab changes. Blocks with the same `group` share the chosen tab on the page and in `localStorage`. There is no syntax highlighting; a panel slot takes a site's own highlighted markup. Core gains `readCodeTab`, `chooseCodeTab` and `watchCodeTab`.
- 0f34ebe: New `i-countdown` (and `<x-ispa::countdown>`, `ispaCountdown` in `ispa-tech/element-blade`): the time left until a date in days, hours, minutes and seconds. Every tick is computed from the clock, so a tab left in the background shows the right time when it is visible again, and a target in the past or an invalid one shows the ended state at once. The server writes `--` in every box and the date as a `<time>`, so a cached page stays correct and nothing moves. Core gains `countdownParts`, `startCountdown`, `countdownTarget` and `countdownWords`.
- df4c5e6: `i-form` and `<x-ispa::form>` take `errorSummary`. After a failed submit a box at the top lists each field in error as a link (label, then the first message) and the focus goes to its heading; in Blade the box is built from the `$errors` bag. A link focuses its field and first shows it: the field raises a bubbling `ispa:reveal` event that a closed `collapse` panel opens on and an inactive `tabs` tab is chosen on (Vue and Alpine). A control without an id gets `<form name>-<path>`. The box follows the fields as they are fixed. New core exports `requestReveal`, `panelIndexOf` and `REVEAL_EVENT`, a new Alpine data component `ispaFormSummary`, and the string `ispa.form.error-summary`.
- 56bc981: `i-input` and `<x-ispa::input>` with `type="email"` take `suggest`. When the field loses the focus and the domain looks like a typo of a known mail domain (`name@gmial.com`), a line under the field offers the corrected address as a button; `suggestDomains` replaces the list. It is a hint only: no error state, and the form still submits what was typed. Without the option nothing changes. New core helper `suggestEmailDomain` (Damerau-Levenshtein distance of at most two on the domain), a new Alpine data component `ispaEmailSuggest` for Blade, and the string `ispa.input.email-suggest`.
- 9e80d6f: New `i-qr-code` (and `<x-ispa::qr-code>`, `ispaQrCode` in `ispa-tech/element-blade`): a QR code drawn as one SVG path that stays sharp at any size, on a white ground with a quiet zone so a phone can read it in dark mode too. Text is stored as UTF-8, so Vietnamese diacritics scan back unchanged; a value too long for a QR code shows an error square instead of throwing. Optional centre icon (error correction forced to the highest level) and a Download button for `qr-code.svg`. Core gains `qrMatrix`, `qrPath`, `qrSvgFile` and `saveTextFile`, and depends on `qrcode-generator`.
- 4b93d50: New `i-save-status` (and `<x-ispa::save-status>`, `ispaSaveStatus` in `ispa-tech/element-blade`): a small line that says whether a form or document is saving, saved or failed, with a Retry button after a failure. Only `saved` and `error` are spoken, so a screen reader does not say "Saving…" on every autosave. "Saved 2 minutes ago" is computed in the browser and refreshed once a minute. In Blade a page script can drive it with the window event `ispa-save-status`. Core gains `relativeTime`.
- 1ebfc2b: New `i-theme-switch` (and `<x-ispa::theme-switch>`, `ispaThemeSwitch` in `ispa-tech/element-blade`): choose light, dark or the system theme (three icon buttons), or one button that flips between light and dark. The choice is kept in `localStorage['ispa.theme']` and written to `<html data-theme>`; `system` follows the OS while the page is open, and several switches on a page stay in step. Under `data-motion="expressive"` the new theme grows from the pressed button as a circle, driven from script with no stylesheet, and only where `document.startViewTransition` exists and reduced motion is off. `<x-ispa::theme-head />` prints a small inline script for `<head>` that applies the stored theme before the first paint; a Vue app calls `applyTheme(readTheme())` before `mount`. Core gains `readTheme`, `applyTheme`, `changeTheme`, `resolveTheme`, `watchSystemTheme` and `watchTheme`.
- 8c86840: A message can carry an `action: { label, onClick?, event? }`: `message.success({ content: 'Post deleted', action: { label: 'Undo', onClick } })`, or `$ispaToast.success({ content, action: { label, event } })` in Blade. The text button sits before the dismiss button; activating it runs `onClick`, dispatches `event` on `window`, then dismisses the message. A message with an action stays at least 10 seconds (a sticky one stays sticky) and is not removed while the focus is inside it. New core helper `runToastAction`.
- e8ff210: `i-toc` and `<x-ispa::toc>` take `layout="chips"`: the headings become one row of chips that scrolls sideways on its own, with the chip being read kept in view (the row scrolls, never the page). `sticky` pins the row to the top of the page. The default list layout is unchanged. New core helpers `chipStripTarget` and `scrollChipIntoStrip`.

### Patch Changes

- Updated dependencies [7125b02]
- Updated dependencies [0f34ebe]
- Updated dependencies [df4c5e6]
- Updated dependencies [56bc981]
- Updated dependencies [9e80d6f]
- Updated dependencies [4b93d50]
- Updated dependencies [059c8bb]
- Updated dependencies [1ebfc2b]
- Updated dependencies [8c86840]
- Updated dependencies [e8ff210]
  - @ispa-tech/element-core@2026.12.3

## 2026.12.2

### Minor Changes

- b9adcc5: New `i-back-to-top` (and `<x-ispa::back-to-top>`, `ispaBackToTop` in `ispa-tech/element-blade`): a round button that appears after the visitor has scrolled down, with an optional ring showing the reading progress. A press scrolls to the top and moves keyboard focus into the page. Core gains `observeScroll` (position, progress and direction, throttled to one call per frame) and `scrollToTop`.
- 89d7745: `i-card` and `<x-ispa::card>` take a `spotlight` option: a soft light and a thin edge highlight that follow the mouse over the card. It shows only under the expressive motion preset, on a device with a mouse or trackpad, and never under reduced motion; without those the card looks exactly as before. New core helper `trackPointer(el)` keeps the pointer position in `--x` and `--y`, and a new Alpine data component `ispaSpotlight` uses it for Blade.
- d21496c: New `i-compare-slider` (and `<x-ispa::compare-slider>`, `ispaCompareSlider` in `ispa-tech/element-blade`): a before and after picture with a draggable divider. The divider is a native range input laid over the box, so the arrow keys, PageUp, PageDown, Home and End work and a screen reader announces a slider. `ratio` is required, as on `image`. Core gains `clampPercent`.
- 3a31f20: `confirm` (Vue) and `$ispaConfirm` (Alpine) take a `confirmText` option: the dialog asks the person to type that text in a field before OK works. The focus starts in the field, OK stays disabled until the trimmed input equals the trimmed text, and Enter in the field confirms only when it matches. The label is the new string `ispa.confirm.type-to-confirm` ("Type {text} to confirm"), which `<x-ispa::strings />` now writes for the page language. Without the option the dialog is exactly as before.
- 9daced7: New `i-password-strength` (and `<x-ispa::password-strength>`, `ispaPasswordStrength` in `ispa-tech/element-blade`): a four-segment meter and a checklist that show how strong the password in a field is. It only informs and never blocks the form. Core gains `checkPassword`, `defaultPasswordRules` and `passwordLevel`; Vietnamese letters with diacritics count as letters.
- 51a57e8: New `i-reading-progress` (and `<x-ispa::reading-progress>`, `ispaReadingProgress` in `ispa-tech/element-blade`): a thin decorative bar fixed to the top or bottom of the window that fills as the visitor reads down the page, or through one article given by a selector.
- e0eeb72: New `i-sticky-header` (and `<x-ispa::sticky-header>`, `ispaStickyHeader` in `ispa-tech/element-blade`): the frame for the site's header that slides away while the visitor scrolls down and comes back on the way up. Keyboard focus inside it, an open `<details>` or an expanded control keeps it shown, and without JavaScript it is a plain sticky header. Core gains `watchStickyHeader` and `stickyHeaderState`.
- e9db0b1: `i-tabs` and `<x-ispa::tabs>` take an `autoplay` option (and `interval`, default 6000 ms): the tabs move on by themselves, with a pause and play button after the tab bar and a thin timer under the chosen tab. A click or key press on the tab bar stops it for good, it waits while the pointer or the focus is in the panel and while the page is in the background, and it never runs under reduced motion. Without the option the tabs render exactly as before. New token `--animate-tab-timer`; the Alpine data component `ispaTabs` reads the same two options.
- 34e78b3: `i-timeline` and `<x-ispa::timeline>` take a `progress` option: under the expressive motion preset the line fills in the brand colour as the page is read, and each item lights up (`data-state="lit"`, otherwise `idle`) once its dot passes the middle of the screen; over the last half-screen of the page the line moves down so the last item always lights. Without the motion switch, under reduced motion and without JavaScript every item is lit and the line is full. Without the option the timeline renders exactly as before. New core helpers `timelineProgress` and `watchTimeline`, and a new Alpine data component `ispaTimeline` for Blade.

### Patch Changes

- Updated dependencies [b9adcc5]
- Updated dependencies [89d7745]
- Updated dependencies [d21496c]
- Updated dependencies [9daced7]
- Updated dependencies [e0eeb72]
- Updated dependencies [34e78b3]
  - @ispa-tech/element-core@2026.12.2

## 2026.12.1

### Minor Changes

- 6e496ba: New `i-action-bar` (and `<x-ispa::action-bar>`, `ispaActionBar` in `ispa-tech/element-blade`): a bar pinned to the bottom of the window for "you have unsaved changes" or "{n} selected", with the page's own buttons in an `actions` slot. Closed it is `hidden` and `inert`; it never takes focus and ignores Escape. In Blade, send `ispa-action-bar` with `{ open, count }` to open, close or update it.
- 56314ec: New `i-banner` (and `<x-ispa::banner>`, `ispaBanner` in `ispa-tech/element-blade`): the shared frame for an announcement strip, a cookie or consent notice and a corner pop-up. It is fixed to the window, remembers a dismissal in local storage (optionally for a number of days) and never carries legal text of its own; the site supplies the words and the buttons. Core gains the banner storage helpers.
- 111005e: New `i-carousel` and `i-carousel-item` (and `<x-ispa::carousel>`, `<x-ispa::carousel-item>`, `ispaCarousel` in `ispa-tech/element-blade`): a native scroll-snap strip with `perView` 1 to 3, arrows, dots, `loop`, `aspect` and `v-model`. Autoplay is off by default; when on, a pause button is always shown, and the carousel stops while hovered, focused or hidden and never starts under reduced motion. Core gains `createCarousel`.
- 75eb92c: New `i-command-palette` (and `<x-ispa::command-palette>`, `ispaCommandPalette` in `ispa-tech/element-blade`): a search box in a native dialog that finds a page or an action as you type and runs it with the keyboard. Ctrl or Cmd with K opens it (`hotkey` changes or turns that off), search ignores case and accents (`dao` finds "Đào tạo"), results can be grouped, and Escape gives the focus back. Core gains `foldText`, `filterCommands` and `matchesHotkey`.
- f972add: New `i-copy-button` (and `<x-ispa::copy-button>`, `ispaCopyButton` in `ispa-tech/element-blade`): a button that copies a `value` or the text of a `target` element, shows Copied with a check for a moment and announces it through a polite live region. It falls back to `execCommand('copy')` outside a secure context and, when both fail, shows a failed label and selects the target text. Core gains `copyText`.
- a7841d7: New `i-image` (and `<x-ispa::image>` with the `ispaImage` Alpine data in `ispa-tech/element-blade`): a picture whose box exists before the file arrives (`width` and `height`, or `ratio`; a missing size warns in Vue and throws in Blade), lazy by default and eager with `fetchpriority="high"` for the `priority` picture, a skeleton or blur placeholder that fades out under the expressive layer, an error fallback, and `srcset`/`sizes` passthrough. The picture itself is never hidden before it loads. Core gains `watchImage`, which also catches a picture that finished before the script started.
- 43e4593: New `i-lightbox` (and `<x-ispa::lightbox>`, `ispaLightbox` in `ispa-tech/element-blade`): a thumbnail grid whose thumbnails are real links to the full images, opening a native `<dialog>` with previous and next (wrapping), a counter, caption, swipe, zoom and Escape that returns focus to the thumbnail. The full file is requested only when it opens. Core gains `wrapIndex`, `nextZoom` and `swipeDirection`; Alpine exports `lockBodyScroll` from its dialog module.
- 460f1c1: New `i-logo-marquee` (and `<x-ispa::logo-marquee>`, `ispaMarquee` in `ispa-tech/element-blade`): customer logos as a wrapped static grid by default, or an endless slow loop with `autoplay`, always with a pause button, paused on hover and focus, off under reduced motion. The track is written twice (the copy is `aria-hidden` and `inert`) so it needs no measuring. Tokens gain `--animate-marquee`.
- 13bc28e: New `i-otp-input` (and `<x-ispa::otp-input>`, `ispaOtp` in `ispa-tech/element-blade`): one real field for a verification code, drawn as separate boxes. Typing, pasting ("12 34-56" gives `123456`), autofill from a text message and Backspace all work on that single field; `complete` fires once per finished code. Numeric or alphanumeric, optional masking, six boxes fit in 320px. Core gains `sanitizeOtp` and `activeCell`.
- a5de321: New `i-plan-compare` (and `<x-ispa::plan-compare>`, `ispaPlanCompare` in `ispa-tech/element-blade`): a real table that compares plans feature by feature, with grouped rows, a highlighted plan, a "Show differences only" switch and an optional seat calculator that totals `price + seatPrice × seats` for each plan. The table scrolls sideways inside its own labelled region, so a narrow screen never scrolls the page.
- 315343c: New `i-rating-summary` (and `<x-ispa::rating-summary>`, `ispaRatingSummary` in `ispa-tech/element-blade`): the average score, read-only stars, the review count and a bar for each star level. With `filterable` each row is a button that picks a star level (and clears it on a second press). Optional `AggregateRating` structured data through `jsonLd` and `itemReviewed`.
- f972add: New `i-text-effect` (and `<x-ispa::text-effect>`, `ispaTextEffect` in `ispa-tech/element-blade`): a headline whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword. The full text is real text in the server HTML and is never hidden by a bare class; an element already on screen (the LCP headline) is shown at once and only an element below the fold waits for its reveal; every motion class is behind the expressive variant. The rotating keyword is off by default and has a pause button when it runs; it never runs under reduced motion. Core gains `createRotator`; Vue gains the `useReveal` composable.
- 7cb51a5: New `i-toc` (and `<x-ispa::toc>`, `ispaToc` in `ispa-tech/element-blade`): a table of contents of real links to the headings of a long page. The heading being read gets `aria-current="location"`, a click scrolls and updates the address bar, and under 1024px the list sits behind a button (without JavaScript it stays open). Core gains `observeHeadings`.

### Patch Changes

- f9ca9fe: Blade tabs gain the expressive sliding indicator that `i-tabs` has: under `data-motion="expressive"` (line type, no reduced motion) `ispaTabs` shows the line under the chosen tab and slides it to the next one, re-placing it when the tabs resize (a web font arriving). Without the switch the markup and the look are unchanged. The Blade table's selected-row tint now fades in 150ms under the switch, as the Vue table does (`ispa-tech/element-blade`).
- 9335c54: Segmented, pricing-toggle and upload no longer animate a size. The segmented indicator and the pricing-toggle highlight take their new width or height at once and play the change with `scale` from their start edge (`moveIndicator` in core, a FLIP move), so only `translate` and `scale` animate; at rest the scale is 1 and they look as before. The upload progress fill slides by `translate` like `i-progress`, mirrored right to left. Blade views follow (`ispa-tech/element-blade`).
- Updated dependencies [56314ec]
- Updated dependencies [111005e]
- Updated dependencies [75eb92c]
- Updated dependencies [f972add]
- Updated dependencies [a7841d7]
- Updated dependencies [43e4593]
- Updated dependencies [13bc28e]
- Updated dependencies [f972add]
- Updated dependencies [7cb51a5]
- Updated dependencies [9335c54]
  - @ispa-tech/element-core@2026.12.1

## 2026.12.0

### Minor Changes

- 1c3569f: Every element component that has a contract and a Vue adapter now has a Blade component (`<x-ispa::name>`), except `chart`. The Alpine plugin gains the behaviour they need: `ispaInputNumber`, `ispaSlider`, `ispaSelect`, `ispaAutoComplete`, `ispaTabs`, `ispaCollapse`, `ispaDropdown`, `ispaMenu`, `ispaPopover` (tooltip and popover), `ispaPopconfirm`, `ispaDialog` (modal and drawer), `ispaTable`, `ispaTree`, `ispaDatePicker`, `ispaTimePicker`, `ispaCascader` and `ispaUpload`, the directive `x-ispa-confirm`, and the magics `$ispaConfirm` and `$ispaNotify`. Put `<x-ispa::strings />` once in the layout so the texts that JavaScript builds (confirm buttons, notification dismiss, tree load error, upload progress) follow the page language; the plugin also reads a `data-ispa-strings` attribute on `<html>`. The Blade package ships in the same release (`ispa-tech/element-blade`, split from `packages/blade`).
- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.

### Patch Changes

- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [c66eb62]
- Updated dependencies [d06d10a]
- Updated dependencies [651b04c]
- Updated dependencies [8509840]
- Updated dependencies [b0fced6]
- Updated dependencies [30d454a]
- Updated dependencies [c749665]
- Updated dependencies [d6fe1b3]
- Updated dependencies [9f26842]
- Updated dependencies [31c144b]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0

## 2.0.0-next.5

### Patch Changes

- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [8509840]
  - @ispa-tech/element-core@2.0.0-next.6

## 2.0.0-next.4

### Patch Changes

- Updated dependencies [b0fced6]
- Updated dependencies [31c144b]
  - @ispa-tech/element-core@2.0.0-next.5

## 2.0.0-next.3

### Patch Changes

- Updated dependencies [d06d10a]
  - @ispa-tech/element-core@2.0.0-next.4

## 2.0.0-next.2

### Patch Changes

- Updated dependencies [9f26842]
  - @ispa-tech/element-core@2.0.0-next.3

## 2.0.0-next.1

### Minor Changes

- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.

### Patch Changes

- Updated dependencies [c66eb62]
- Updated dependencies [651b04c]
- Updated dependencies [c749665]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0-next.2
