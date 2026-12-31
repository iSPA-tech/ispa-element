# @ispa-tech/element-core

## 2026.12.28

### Patch Changes

- 6647579: **Date picker, range picker** (Vue, React, Blade): `inputFormats` (`input-formats`) lists other formats that a person may type, such as `D/M/YYYY` in a field that shows `31 Dec 2026`. The field keeps showing `format`. A text that two of the formats read as two different dates is refused, not guessed. Without the prop nothing changes.
- 1d06d20: Findings from the reference applications:
  
  - **Alert**: `headingLevel` sets the level of the title in the outline of the page, 1 to 6. It stays 3 without it.
  - **Select** (Vue, React, Blade): the list has the name of the field's label. It had the placeholder, such as "No coach" for the field "Coach". A test that finds the field by its label alone may now find the list as well: look for the role `combobox` with that name.
  - **Modal** (React): `destroyOnClose` takes the content away after the dialog has closed, as in Vue.
  - **React and Vue**: `routeLinks(navigate, { base })` makes a click handler for the element around the page. It gives plain clicks on the links that components draw from an `href` to the router of the application, so the page does not load again.
  - **Form item**: the message under a field starts 2px lower in the web packages, and 6px lower in Blade, so the focus ring of the field does not touch it. The height of the item stays the same for a message of one line.
- 8762b6e: **Table**: a table can fit its box. `stack` shows every record as a block of labels and values below a width of the table's own box, and `fold` on a column moves its cell under the row. Every cell is on the page once, so a resize keeps the focus, the selection and the fields of a form. `label` names a value there, and `caption` names the table. Without the new settings nothing changes. In Vue, React and Blade.

## 2026.12.27

### Patch Changes

- e7acc9e: **Vue: a click on Cancel is no longer lost when the focus was in a field that is not valid.** Leaving the field showed its message, the message moved the button down, and the release missed it. This happened where the space between the items is smaller than the message: with `space-y-*` on the page, two messages at once, an error summary, or the inline layout. The rules still run at the blur; the message, the state and the summary are drawn when the press is over. The suggestion line of an email `input` (Vue and Blade) waits in the same way.
- 269d8c9: A link button and the suggestion of an input keep their readable colour under the pointer and change their underline. In the dark theme the hover colour had a contrast of 3.06:1.
- 5accc35: A tap on a toast or a notification no longer holds it for ever on a touch screen. Only a mouse or a pen over it stops its clock, and the focus as before. In Vue, React and Blade.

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
- e373e1a: An Enter or Escape that only ends a word of an input method (Vietnamese Telex, pinyin) no longer acts on the page, also in Safari, which sends that key after the word has ended. Until now it could choose an option, add a tag, take a suggestion, save an edited text, confirm a dialog, search, change the page of a pagination, or close a list, a picker, a popover, a tooltip or a dialog. Astro gets this through `element-html`, Blade through `element-alpine` and its input.
- e373e1a: While an input method composes (Vietnamese Telex, pinyin), a select, an auto-complete and a cascader no longer ask the page at each step. The text shows and filters the listed options, and `search` (`onSearch` in React) comes when the word is finished, or when the text has stayed the same for 400 ms. Each text comes once. So a phone keyboard that composes every word still brings results to a person who stops and looks. An answer to the text before that arrives in between is not taken with Enter. The value of an auto-complete still follows each step. In Vue the text of an input or a textarea is no longer lost when the person leaves the field in the middle of a word and the browser does not end the composition first (Chromium does).
- 82c2c93: The npm page of each package links to the documentation and to the issue tracker.
- e373e1a: A name is found and compared by its letters and not by how their marks are stored. "Đặng" finds a name that is stored with its marks apart (NFD), in the select, the auto-complete and the cascader of Vue and Blade. `confirmText` accepts the same name in the other form, `optionsFor` takes a text that the server gave back in another form, and the character count of the Svelte and Astro input and textarea counts such a letter once. The text itself is passed on as it was typed.

## 2026.12.25

### Minor Changes

- 63d9a90: **A choice in the open panel of a picker that needs OK is sent when the person presses Save.** A press on Save, or on a link or another field, closed the panel and dropped the choice, so the form sent the old value while the fields had just shown a new one. This was so for `IRangePicker` with `show-time`, `ITimeRangePicker`, `IDatePicker` with `show-time` and `ITimePicker`.
  
  - A press outside, on anything, now commits a complete and valid choice, before the press does its work. Enter in the field, and a submit from a script, do so too.
  - Half a pair stays in the fields, marked invalid with "Enter both dates" or "Enter both times", and the form is not sent. A missing end that is opened again shows the month of the other one.
  - Escape still drops the choice. On a touch screen a finger that scrolls the page does nothing to the open panel.
  
  **Migration.** A press on the empty page used to cancel the choice, and so did a press on a button of the page. Both now take it. Tell people to press Escape, and let a Cancel button of the page write the old value back.
  
  `element-core` exports the rule that all web packages now share, `createPickerDraft`, `holdSubmit` and `onPressOutside`, for adapters.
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
- 2d88db8: `ISelect` can search on a server: `onSearch` reports the typed text, `filterOption={false}` leaves the filter to the server, and `optionsFor` names the text that `options` answer, so that the result of an older search cannot be chosen. A chosen value keeps its label when a later answer does not hold it. Without these props the field works as before.
- 2d88db8: A field whose options come from a server no longer offers the options of an older search as the result of the new one. Before, a person who typed new text and pressed Enter before the answer came chose the first result of the old text. This applies to `ISelect` with `filterOption` set to `false`, and to `IAutoComplete` of Vue: after new text nothing is active until new options come, and while `loading` is on with the old options they stay in sight but cannot be chosen.
  
  New and optional: `optionsFor`, the text that `options` answer. With it the field also knows an answer that comes late, a request that failed and the time before a request is sent. A page that sets it should set it together with the options.
  
  A chosen value keeps its label when a later answer does not hold it.
- 4fc8d1f: A theme chosen in one tab is shown in the other open tabs of the site. A switch that follows the system no longer stores its own `system` over the choice made in another tab. `element-core` has a new function `showTheme`, which shows a theme and stores nothing.

## 2026.12.24

### Minor Changes

- 8a177dc: A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.
  
  Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.
- 74c7794: Pagination: `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page. `ITable` takes it in its `pagination`. The defaults do not change: `item` in Vue, `page` in React, Svelte, React Native and Flutter (`IPaginationKeep`). `element-core` exports the rule as `pageAfterResize`.

### Patch Changes

- 06bb236: `parseDate` reads month names back. With `MMMM` or `MMM` in the format it takes the name that `formatDate` writes in the same locale (new last argument, `en-US` by default), in upper or lower case; before, every text in such a format was refused. A text that two dates fit is now refused instead of guessed: `111 2026` in `DM YYYY` is 1 November or 11 January. Formats with something between the numbers read what they read before.
- 9a32955: React has the confirm dialog: put one `<IConfirm />` near the root and call `confirm({ title: 'Delete this post?', okType: 'danger', onOk: () => remove(id) })` from anywhere. OK is busy while the promise of `onOk` runs, a rejection keeps the dialog open, and `confirmText` asks for a text first. The styles are in `@ispa-tech/element-css/confirm.css`. `element.css` of `element-html` contains them too.
- 34cf6a0: React has the theme switch: `<IThemeSwitch />` for light, dark and system, and `variant="toggle"` for one button. The choice is kept in the browser and shared by every switch on the page. The styles are in `@ispa-tech/element-css/theme-switch.css`. `element.css` of `element-html` contains them too.
- de4df31: React has the toast: put one `<IToast />` near the root and call `message.success('Saved')`, `error`, `warning`, `info` or `loading` from anywhere, with the same arguments, keys, counting and Undo button as in Vue. While a modal dialog is open the messages show over it and can be used. The styles are in `@ispa-tech/element-css/toast.css`. `element.css` of `element-html` contains them too.

## 2026.12.23

### Patch Changes

- 9c70532: The drawer keeps the end of its header free for the close button. What `extra` holds, and a long title, lay under the button before: the last action of `extra` could not be pressed. A drawer with a short title and no `extra` looks the same. Markup copied into an HTML page needs no change.
- 265d1a4: A stat tile draws the currency sign on the side the locale writes it, as in Vue: `$187,268` and no longer `187,268 $`. A negative amount reads `-$187,268` in every adapter; Vue wrote `$-187,268`.

## 2026.12.22

First stable release under the shared CalVer number; no change since 2026.12.21.

## 2026.12.21

### Patch Changes

- 4b0c7ad: On a development server, `IButton` now says in the console when it gets a `variant` or a `size` it does not know: which value, what is drawn instead, and the supported values. Each wrong value is said once. The button looks as it did before. Test runs (`NODE_ENV=test`), production builds and pages without a bundler stay silent, and no prop type changed.
- 4015219: One Escape closes the layer on top only. A popover, a dropdown or the panel of a picker that is still open under a modal dialog no longer takes the key: the dialog closes first and the panel at the next Escape. A panel inside the dialog still closes before it. In HTML, Svelte and Astro this concerns a popover that opens on hover, on focus or from a script. New in the core package: `isUnderDialog`.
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
- d9733e0: The tag `ispa-popconfirm` takes a question with markup from `<template data-part="title">` and `<template data-part="description">`. The style sheet of the switch shows the text of its state when `text-on` and `text-off` are both written.
- b7e20a9: React: `ITree` takes `empty` and says "No data" when it has no nodes. `ITimeRangePicker` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair and says why. Without either prop the two still swap without a word.
  
  A tree whose nodes arrive later shows "No data" until they do. Pass `empty` for what should show meanwhile (`empty=""` for nothing), and move a message of the page's own for an empty tree into it, or the page shows two.
- 82f4fc7: A disabled React `ISelect` looks disabled: the sunken fill, the faint text, the calm edge and the `not-allowed` cursor, as in Vue and Blade, and its box carries `aria-disabled` as in Vue. It kept the look of an enabled field.
- 3fd8e4c: A modal, drawer, lightbox or Vue confirm over another one: when both close in one update, or the lower one closes first, the focus goes back to the control of the page that opened the lower one, in any order of the markup. It used to be lost. The focus also goes back when the page removes an open dialog instead of closing it. New in the core: `keepFocus(dialog)`.
- aa697e1: A loading switch keeps the keyboard focus and is announced as busy; it no longer carries the `disabled` attribute. It has `aria-disabled="true"` and `aria-busy="true"`, as a loading button has, looks the same, and no press toggles it. A page that styles or looks up `[disabled]` on a loading switch must use `[aria-busy="true"]`. What a form sends is unchanged: a named switch sends its current value while it is loading, and nothing when it is disabled. The Blade switch changes the same way.
- 5778e33: New helpers `awaitsOtherEnd` (a typed end of a range is out of order with the old value of the other end, so the pair waits instead of being swapped) and `secondOfDay` (to put two times in order). The date range and time range pickers of Vue, React and Alpine share them.

## 2026.12.19

### Patch Changes

- 730634a: Form rules: a rule that only says `required` again accepts a number, a boolean, a list, a date or an object when the form item has a label. Since 2026.12.11 such a value failed with the rule's message (or "is not a string"), so a form with a required number field could not be sent unless the rule also had a `type`.

## 2026.12.18

### Patch Changes

- b0442b0: Form rules validate when Node loads the package without a bundler.
  
  On a server render, and in a test runner that does not bundle dependencies (Vitest without `server.deps.inline`), every form rule failed with "Schema is not a constructor": Node loads the CommonJS build of async-validator and hands over its class under `default`. The core now takes the class from either shape, so a project needs no setting of its own for this.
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
- 2cec91f: The fixes of a design review of every Vue component, UX first.
  
  Defaults that could lose work: a confirm or popconfirm for a destructive action starts on Cancel; a modal does not close while it saves; error toasts and notifications stay until dismissed; an upload with `maxCount` 1 replaces the file only after the new one is accepted; a popover opens on click and takes the focus; a popconfirm stays open when its promise rejects.
  
  Forms: an item validates on blur first and on change once it shows an error; the one-time code and colour inputs report to the form; every field looks disabled inside a disabled form; choice controls show the error ring; the time range picker has `allowOvernight` and says when it swaps the two times.
  
  Data: a child column of a grouped table header sorts; a table always scrolls sideways and a sort returns to page 1; sortable headers are buttons; charts fit their labels to the width, the donut has a legend, and there are loading, empty and error states; the tree has an empty slot and a retry row.
  
  Public widgets: a testimonial with an avatar shows its author again; the price picker no longer rounds cents away; the logo marquee resumes after Pause; ticker links work in both copies; the attention strip counts every item.
  
  Look: text fields focus with a thin ring and a soft halo and hover in a neutral colour; new tokens `primary-mark`, `success-mark`, `warning-mark`, `danger-mark`, `info-mark`, `track`, `danger-hover` and the layers `--z-*`; dark `surface-sunken` and `surface-hover` differ from the page; the bars at the bottom edge stack; menus scroll when they are taller than the window.
  
  The packages built on the compiled CSS (HTML, React, Svelte, Astro, Alpine) take the new looks through the recipes. The behaviour changes above are in the Vue package only; the Blade package keeps its own looks and behaviour until the shared behaviour is settled and ported.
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

## 2026.12.16

### Patch Changes

- f266767: A drawer slides in from the edge it is on, on every platform. On the right and at the bottom the slide was missing: opening moves the focus into the panel while that is still off the screen, and the browser scrolled the dark area to it, so the panel stood in its place from the start. The slide is now also there without `data-motion="expressive"`, and the panel stays solid while only the dark area fades in. The same change is in the Blade package.

## 2026.12.15

### Patch Changes

- 0876b42: The checkbox tick shows in an app that imports Tailwind as `important`: the draw animation now starts the stroke itself, and no utility holds the tick hidden.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

### Patch Changes

- d2480d8: The first release of the native components for mobile apps, over 60 of them, with the names and the props of `@ispa-tech/element-react`:
  
  - React Native: `@ispa-tech/element-react-native` on npm. Plain views without a Tailwind engine, Reanimated or a gesture library, for Expo and for React Native 0.81 or later.
  - Flutter: `ispa_element` on pub.dev, for Flutter 3.44 or later.
  
  `@ispa-tech/element-core` can be imported by part, such as `@ispa-tech/element-core/table`, and reads a countdown aloud in an engine without `Intl.ListFormat`.

## 2026.12.12

### Minor Changes

- f3f8635: Recipes for the button, the text field, the text area, the select, the checkbox, the radio, the form item, the tabs, the table, the pagination and the modal. A recipe can name the native element that its block is (`reset`) and a look that an attribute brings (`states`), such as `disabled` on a button.
- 971b4af: `none` as the `variant` of a badge or an alert and as the `color` of a tag, in Vue and Blade: the component keeps its shape and has no colours, so a class of the page gives them.
- 621ab27: `pageWindow`, `pageCount` and `pageRange`: the page numbers and jumps of a pagination, how many pages there are, and which items a page shows.
- c1fada4: Date, range and time pickers: the pointer on the selected day keeps the primary colour (it became white text on a near white background), and the Today, Now and OK buttons and the presets show the focus ring.
  
  `element-core` has the recipes of the components that `@ispa-tech/element-react` has, the modal dialog controller, and the texts of a stat tile (`formatStat`, `statDelta`).

### Patch Changes

- b71a052: Avatar, in Vue and Blade: the disc behind the initials is there in dark mode. It had the colour of the page, so only the letters were left. It reads the new token `--color-avatar`: `--color-surface-sunken` in light mode, as before, and `base-600` in dark mode.
- 94d7a0c: Avatar group, in Vue and Blade: the next avatar no longer covers the second initial. The avatars overlap by 4px, or 2px when `small` (it was 8px), and the initials are a little smaller than in an avatar alone. A row is therefore a few pixels wider.
- 7d80a5b: `element-core` is marked free of side effects, so a bundle holds only the parts it uses. The Alpine script for static pages is 17 KB smaller.
- 3f00311: Editable text, in Vue and Blade: the field grows with a large font, such as that of a page title. It was 36px high, so large letters were cut off.
- 10c5f46: Stat strip, in Vue and Blade: the hairlines between the tiles are there. Each tile drew its right and bottom line, and the background of the next tile covered it.

## 2026.12.11

### Patch Changes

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

## 2026.12.10

First stable release under the shared CalVer number; no change since 2026.12.9.

## 2026.12.9

### Patch Changes

- 7b349a9: Fixed: turning on reduced motion while a page is open now stops automatic movement at once. Before, the carousel autoplay and the rotation of `banner`, `tabs` autoplay and the `text-effect` keyword read the OS setting only when they started, so they kept moving. `createRotator` and `createCarousel` now read the setting at every step: while reduced motion is on they hold still, and they continue when it is turned off. The pause the person chose is kept. CSS loops (ticker, logo marquee) already followed the setting live.

## 2026.12.8

### Minor Changes

- dbb8fb2: The ticker (`i-ticker`, `<x-ispa::ticker>`) now moves at a steady pace: the new `speed` prop (pixels a second, default 60) sets how long one loop lasts from the measured width of the line, so a line of twenty items no longer runs three times faster than a line of three. `duration` now defaults to 0 and, when set above 0, replaces that measure. Core gains `marqueeSeconds(copyWidth, speed)`. Fixed: the `duration` of the ticker and of `i-logo-marquee` had no effect and every loop took 40s, because the tokens resolved `--animate-marquee` once on `:root`; it now sits in an `@theme inline` block and is read on the track.

### Patch Changes

- a96b7d6: `i-upload` (and `ispaUpload` behind `<x-ispa::upload>`) now raises `reject` with the files that `accept` turned away, from a drop or from the file dialog, so the page can tell the person why nothing was added: the Vue component emits `reject(files)` and Alpine dispatches `reject` with `{ files }` on the root. Before, those files were dropped with no word. `acceptsFile` in core now reads `*` and `*/*` as every file, as the file input does, instead of turning every file away.

## 2026.12.7

### Minor Changes

- c880d63: New `i-calendar` (and `<x-ispa::calendar>` with `ispaCalendar` in `ispa-tech/element-blade`): a month view of events. The grid always has six rows, so moving to another month never changes its height. A cell shows at most `maxEvents` titles, then "+N more"; below `md` the cells show dots and a list of the days with events sits under the grid, so a phone reads the month with no tap. An event with an `end` shows on every day it covers; on a day, all-day events come first, then by time, then by title. With `selectable` the dates are buttons with one tab stop: arrows move by a day or a week, Home and End go to the start or end of the week, PageUp and PageDown change the month, Enter and Space select. In Blade, previous, next and today are plain links that keep the other query parameters and set `?month=YYYY-MM`, so the month works with no script; `calendar-select` and `calendar-month` are raised as DOM events. Core gains `calendarMonthGrid`, `shiftCalendarMonth`, `eventsByDay`, `eventTime` and `todayKey`; the PHP class `IspaTech\Element\Blade\CalendarMonth` reads the same shared fixture.
- c1df2f5: Add `color-input`: a colour field with a native swatch, a hex box that reads `#abc`, `abc` and `#AbCdEf`, optional preset swatches (a radio group) and an optional WCAG contrast line. Core exports `parseHex`, `contrastRatio` and `passesAA`; the Blade view has a PHP twin (`Color`) that reads the same fixture.

## 2026.12.6

First stable release under the shared CalVer number; no change since 2026.12.5.

## 2026.12.5

### Minor Changes

- 9e51d84: New `i-add-to-calendar` (and `<x-ispa::add-to-calendar>` in `ispa-tech/element-blade`): a button that opens the dropdown menu with links to add one event to Google Calendar, Outlook.com or any calendar app through an `.ics` file. A start with an offset or `Z` becomes UTC, a start with no offset stays floating local time, and a date alone is an all-day event with the next day as its exclusive end. `repeat` and `until` add the recurrence rule; Outlook.com has no repeating link, so its item is left out then. The `.ics` follows RFC 5545 (CRLF, folding at 75 octets without splitting a UTF-8 character, escaped text, a stable `UID` and a `DTSTAMP` equal to the start), and is offered as a `data:` link with the `download` attribute. No request is made to a calendar service until the visitor opens a link. Core gains `calendarEvent`, `googleCalendarUrl`, `outlookCalendarUrl`, `icsText` and `icsDataUrl`; Blade has the same reading in `IspaTech\Element\Blade\Calendar`, so every link is written on the server, and both read the same fixtures (`packages/contracts/fixtures/add-to-calendar.json`) and give byte-identical output.
- 4eeb957: New `i-app-download` (and `<x-ispa::app-download>`, `ispaAppDownload` in `ispa-tech/element-blade`): the App Store and Google Play links of a mobile app as plain text buttons, with no store artwork (a site may put its own badge in the `ios` and `android` slots). Both links start with the same neutral look; once script has read the visitor's platform, only the colours of the matching store link change, so nothing moves. `qr` adds a QR code with a caption from the `md` breakpoint up, by CSS alone. Core gains `detectPlatform()`.
- 7655864: New `i-embed` (and `<x-ispa::embed>`, `ispaEmbed` in `ispa-tech/element-blade`): a video, a map or any `https:` page in a frame that keeps its box. A video or a map shows a poster (a neutral panel for a map) and one button first, and loads nothing from the third party until the visitor presses it; the frame then takes the same box and the focus. Without JavaScript the button is a link to the original address. Every frame has a `title`, falling back to the provider string. Core gains `parseEmbed` (YouTube watch, short, live, shorts and embed addresses, Vimeo page addresses, Google Maps embed addresses), `embedFrameSrc`, `youtubePoster` and `mapSearchLink`; Blade has the same reading in `IspaTech\Element\Blade\Embed`.
- 8240a35: New `i-sortable-list` (and `<x-ispa::sortable-list>` with `<x-ispa::sortable-list.item>`, `ispaSortableList` in `ispa-tech/element-blade`): a list the visitor reorders with a handle. From the keyboard, Space or Enter on a handle picks the item up, the arrows, Home and End move it, Space or Enter drops it, Escape puts it back and Tab drops it and moves on; the focus stays on the handle and a live region announces every step. A pointer drag uses pointer capture and `touch-action: none`, with no auto-scroll. `update:modelValue` and `change` fire once, on the drop. In Blade the hidden `name[]` inputs move with the rows, so a plain form post sends the new order. Core gains `moveItem`, the `sortableKeys` reducer, `pointerTarget`, `slideOffset` and `startPointerSort`.
- 7df555d: New `i-ticker` (and `<x-ispa::ticker>`, `ispaTicker` in `ispa-tech/element-blade`): one line of short news items, with an optional leading chip, that scrolls slowly and replaces the obsolete `<marquee>` of a top bar. A pause button is always shown while the loop runs; the pointer over the line, focus on a link and a hidden tab pause it as well. The server HTML holds the first copy only; the script adds the second (`aria-hidden`, `inert`) and starts the loop. Under reduced motion, or with `autoplay` off, there is no loop and the line scrolls sideways by hand. Core gains `watchDocumentHidden`.

## 2026.12.4

### Minor Changes

- 69f5076: New `i-editable-text` (and `<x-ispa::editable-text>`, `ispaEditableText` in `ispa-tech/element-blade`): text that turns into a field when the visitor presses its pencil. Enter saves, Escape cancels and returns the focus to the pencil, and leaving the field saves only a changed text. An empty text is refused with a message, an unchanged one closes without a save. A save that takes time reports back with `done()`; `done('message')` keeps the field open with the typed text and shows the error, and never puts the old text back. Core gains `editOutcome`.
- a481a31: New `i-float-button` (and `<x-ispa::float-button>`, `ispaFloatButton` in `ispa-tech/element-blade`): round buttons fixed to the bottom corner for a call, a chat or an email, alone or behind one main button that opens them (`aria-expanded`, Escape, a press outside). The stack keeps clear of the device's safe area. It sets `--ispa-float-offset-end` or `--ispa-float-offset-start` on the page's root element, and `back-to-top` on the same side now sits above the stack instead of over it; without a float button nothing changes. Core gains `watchFloatOffset`.
- ce4021e: New `i-network-status` (and `<x-ispa::network-status>`, `ispaNetworkStatus` in `ispa-tech/element-blade`): a small bar that says when the connection is lost and, for 3 seconds, when it is back. It shows nothing while the page is online, and its `role="status"` element is already in the page so the first change is spoken. Core gains `watchNetwork` and `networkNotice`.
- 0ac1d1f: New `i-read-more` (and `<x-ispa::read-more>`, `ispaReadMore` in `ispa-tech/element-blade`): a block of text cut to a number of lines, with a button that shows the rest and takes it back. The button exists only when the text is really cut off, and it is added or removed when the box is resized or the web fonts load. Its row is reserved until the first measurement, and without JavaScript the Blade view shows the whole text. Core gains `isClamped` and `watchClamp`.
- 6c38039: New `i-share-button` (and `<x-ispa::share-button>`, `ispaShareButton` in `ispa-tech/element-blade`): opens the share sheet of the device where the browser has the Web Share API (a closed sheet is silent), and otherwise a small menu of plain share links for Facebook, X, LinkedIn and email plus a copy-link item. The menu is a `<details>` in the server HTML, so the links work without JavaScript; it closes on Escape, on a press outside and when the focus leaves, and the arrow keys move between the items. Core gains `shareTargets`, `canNativeShare` and `nativeShare`.
- c047807: `i-text-effect` and `<x-ispa::text-effect>` take `effect="circle"`: the text laid around a circle with SVG `textPath`, as a badge or a seal, with `size` (width in px, default 120) and `speed` (`slow`, `normal` or `none`). The real text is in the page once, visually hidden, and the ring is hidden from assistive technology, so it is decorative only. The ring turns inside its box, only under the expressive motion preset and never under reduced motion; without the preset it is a still ring. Core gains `circleLayout`, `circleSpeed` and `CIRCLE_PATH`.

## 2026.12.3

### Minor Changes

- 7125b02: New `i-code-block` (and `<x-ispa::code-block>`, `ispaCodeBlock` in `ispa-tech/element-blade`): a block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn). The panels share one grid cell, so the block keeps the height of the tallest and nothing below moves when the tab changes. Blocks with the same `group` share the chosen tab on the page and in `localStorage`. There is no syntax highlighting; a panel slot takes a site's own highlighted markup. Core gains `readCodeTab`, `chooseCodeTab` and `watchCodeTab`.
- 0f34ebe: New `i-countdown` (and `<x-ispa::countdown>`, `ispaCountdown` in `ispa-tech/element-blade`): the time left until a date in days, hours, minutes and seconds. Every tick is computed from the clock, so a tab left in the background shows the right time when it is visible again, and a target in the past or an invalid one shows the ended state at once. The server writes `--` in every box and the date as a `<time>`, so a cached page stays correct and nothing moves. Core gains `countdownParts`, `startCountdown`, `countdownTarget` and `countdownWords`.
- df4c5e6: `i-form` and `<x-ispa::form>` take `errorSummary`. After a failed submit a box at the top lists each field in error as a link (label, then the first message) and the focus goes to its heading; in Blade the box is built from the `$errors` bag. A link focuses its field and first shows it: the field raises a bubbling `ispa:reveal` event that a closed `collapse` panel opens on and an inactive `tabs` tab is chosen on (Vue and Alpine). A control without an id gets `<form name>-<path>`. The box follows the fields as they are fixed. New core exports `requestReveal`, `panelIndexOf` and `REVEAL_EVENT`, a new Alpine data component `ispaFormSummary`, and the string `ispa.form.error-summary`.
- 56bc981: `i-input` and `<x-ispa::input>` with `type="email"` take `suggest`. When the field loses the focus and the domain looks like a typo of a known mail domain (`name@gmial.com`), a line under the field offers the corrected address as a button; `suggestDomains` replaces the list. It is a hint only: no error state, and the form still submits what was typed. Without the option nothing changes. New core helper `suggestEmailDomain` (Damerau-Levenshtein distance of at most two on the domain), a new Alpine data component `ispaEmailSuggest` for Blade, and the string `ispa.input.email-suggest`.
- 9e80d6f: New `i-qr-code` (and `<x-ispa::qr-code>`, `ispaQrCode` in `ispa-tech/element-blade`): a QR code drawn as one SVG path that stays sharp at any size, on a white ground with a quiet zone so a phone can read it in dark mode too. Text is stored as UTF-8, so Vietnamese diacritics scan back unchanged; a value too long for a QR code shows an error square instead of throwing. Optional centre icon (error correction forced to the highest level) and a Download button for `qr-code.svg`. Core gains `qrMatrix`, `qrPath`, `qrSvgFile` and `saveTextFile`, and depends on `qrcode-generator`.
- 4b93d50: New `i-save-status` (and `<x-ispa::save-status>`, `ispaSaveStatus` in `ispa-tech/element-blade`): a small line that says whether a form or document is saving, saved or failed, with a Retry button after a failure. Only `saved` and `error` are spoken, so a screen reader does not say "Saving…" on every autosave. "Saved 2 minutes ago" is computed in the browser and refreshed once a minute. In Blade a page script can drive it with the window event `ispa-save-status`. Core gains `relativeTime`.
- 059c8bb: `i-text-effect` and `<x-ispa::text-effect>` get the effect `annotate` with the props `mark` (`underline`, `circle`, `box` or `highlight`) and `color` (`primary`, `warning` or `danger`). The text stays a plain text node and a decorative svg draws the mark; under the expressive motion preset the stroke draws in once when the element is revealed, otherwise it is drawn at once. New core export `ANNOTATE_PATHS`.
- 1ebfc2b: New `i-theme-switch` (and `<x-ispa::theme-switch>`, `ispaThemeSwitch` in `ispa-tech/element-blade`): choose light, dark or the system theme (three icon buttons), or one button that flips between light and dark. The choice is kept in `localStorage['ispa.theme']` and written to `<html data-theme>`; `system` follows the OS while the page is open, and several switches on a page stay in step. Under `data-motion="expressive"` the new theme grows from the pressed button as a circle, driven from script with no stylesheet, and only where `document.startViewTransition` exists and reduced motion is off. `<x-ispa::theme-head />` prints a small inline script for `<head>` that applies the stored theme before the first paint; a Vue app calls `applyTheme(readTheme())` before `mount`. Core gains `readTheme`, `applyTheme`, `changeTheme`, `resolveTheme`, `watchSystemTheme` and `watchTheme`.
- 8c86840: A message can carry an `action: { label, onClick?, event? }`: `message.success({ content: 'Post deleted', action: { label: 'Undo', onClick } })`, or `$ispaToast.success({ content, action: { label, event } })` in Blade. The text button sits before the dismiss button; activating it runs `onClick`, dispatches `event` on `window`, then dismisses the message. A message with an action stays at least 10 seconds (a sticky one stays sticky) and is not removed while the focus is inside it. New core helper `runToastAction`.
- e8ff210: `i-toc` and `<x-ispa::toc>` take `layout="chips"`: the headings become one row of chips that scrolls sideways on its own, with the chip being read kept in view (the row scrolls, never the page). `sticky` pins the row to the top of the page. The default list layout is unchanged. New core helpers `chipStripTarget` and `scrollChipIntoStrip`.

## 2026.12.2

### Minor Changes

- b9adcc5: New `i-back-to-top` (and `<x-ispa::back-to-top>`, `ispaBackToTop` in `ispa-tech/element-blade`): a round button that appears after the visitor has scrolled down, with an optional ring showing the reading progress. A press scrolls to the top and moves keyboard focus into the page. Core gains `observeScroll` (position, progress and direction, throttled to one call per frame) and `scrollToTop`.
- 89d7745: `i-card` and `<x-ispa::card>` take a `spotlight` option: a soft light and a thin edge highlight that follow the mouse over the card. It shows only under the expressive motion preset, on a device with a mouse or trackpad, and never under reduced motion; without those the card looks exactly as before. New core helper `trackPointer(el)` keeps the pointer position in `--x` and `--y`, and a new Alpine data component `ispaSpotlight` uses it for Blade.
- d21496c: New `i-compare-slider` (and `<x-ispa::compare-slider>`, `ispaCompareSlider` in `ispa-tech/element-blade`): a before and after picture with a draggable divider. The divider is a native range input laid over the box, so the arrow keys, PageUp, PageDown, Home and End work and a screen reader announces a slider. `ratio` is required, as on `image`. Core gains `clampPercent`.
- 9daced7: New `i-password-strength` (and `<x-ispa::password-strength>`, `ispaPasswordStrength` in `ispa-tech/element-blade`): a four-segment meter and a checklist that show how strong the password in a field is. It only informs and never blocks the form. Core gains `checkPassword`, `defaultPasswordRules` and `passwordLevel`; Vietnamese letters with diacritics count as letters.
- e0eeb72: New `i-sticky-header` (and `<x-ispa::sticky-header>`, `ispaStickyHeader` in `ispa-tech/element-blade`): the frame for the site's header that slides away while the visitor scrolls down and comes back on the way up. Keyboard focus inside it, an open `<details>` or an expanded control keeps it shown, and without JavaScript it is a plain sticky header. Core gains `watchStickyHeader` and `stickyHeaderState`.
- 34e78b3: `i-timeline` and `<x-ispa::timeline>` take a `progress` option: under the expressive motion preset the line fills in the brand colour as the page is read, and each item lights up (`data-state="lit"`, otherwise `idle`) once its dot passes the middle of the screen; over the last half-screen of the page the line moves down so the last item always lights. Without the motion switch, under reduced motion and without JavaScript every item is lit and the line is full. Without the option the timeline renders exactly as before. New core helpers `timelineProgress` and `watchTimeline`, and a new Alpine data component `ispaTimeline` for Blade.

## 2026.12.1

### Minor Changes

- 56314ec: New `i-banner` (and `<x-ispa::banner>`, `ispaBanner` in `ispa-tech/element-blade`): the shared frame for an announcement strip, a cookie or consent notice and a corner pop-up. It is fixed to the window, remembers a dismissal in local storage (optionally for a number of days) and never carries legal text of its own; the site supplies the words and the buttons. Core gains the banner storage helpers.
- 111005e: New `i-carousel` and `i-carousel-item` (and `<x-ispa::carousel>`, `<x-ispa::carousel-item>`, `ispaCarousel` in `ispa-tech/element-blade`): a native scroll-snap strip with `perView` 1 to 3, arrows, dots, `loop`, `aspect` and `v-model`. Autoplay is off by default; when on, a pause button is always shown, and the carousel stops while hovered, focused or hidden and never starts under reduced motion. Core gains `createCarousel`.
- 75eb92c: New `i-command-palette` (and `<x-ispa::command-palette>`, `ispaCommandPalette` in `ispa-tech/element-blade`): a search box in a native dialog that finds a page or an action as you type and runs it with the keyboard. Ctrl or Cmd with K opens it (`hotkey` changes or turns that off), search ignores case and accents (`dao` finds "Đào tạo"), results can be grouped, and Escape gives the focus back. Core gains `foldText`, `filterCommands` and `matchesHotkey`.
- f972add: New `i-copy-button` (and `<x-ispa::copy-button>`, `ispaCopyButton` in `ispa-tech/element-blade`): a button that copies a `value` or the text of a `target` element, shows Copied with a check for a moment and announces it through a polite live region. It falls back to `execCommand('copy')` outside a secure context and, when both fail, shows a failed label and selects the target text. Core gains `copyText`.
- a7841d7: New `i-image` (and `<x-ispa::image>` with the `ispaImage` Alpine data in `ispa-tech/element-blade`): a picture whose box exists before the file arrives (`width` and `height`, or `ratio`; a missing size warns in Vue and throws in Blade), lazy by default and eager with `fetchpriority="high"` for the `priority` picture, a skeleton or blur placeholder that fades out under the expressive layer, an error fallback, and `srcset`/`sizes` passthrough. The picture itself is never hidden before it loads. Core gains `watchImage`, which also catches a picture that finished before the script started.
- 43e4593: New `i-lightbox` (and `<x-ispa::lightbox>`, `ispaLightbox` in `ispa-tech/element-blade`): a thumbnail grid whose thumbnails are real links to the full images, opening a native `<dialog>` with previous and next (wrapping), a counter, caption, swipe, zoom and Escape that returns focus to the thumbnail. The full file is requested only when it opens. Core gains `wrapIndex`, `nextZoom` and `swipeDirection`; Alpine exports `lockBodyScroll` from its dialog module.
- 13bc28e: New `i-otp-input` (and `<x-ispa::otp-input>`, `ispaOtp` in `ispa-tech/element-blade`): one real field for a verification code, drawn as separate boxes. Typing, pasting ("12 34-56" gives `123456`), autofill from a text message and Backspace all work on that single field; `complete` fires once per finished code. Numeric or alphanumeric, optional masking, six boxes fit in 320px. Core gains `sanitizeOtp` and `activeCell`.
- f972add: New `i-text-effect` (and `<x-ispa::text-effect>`, `ispaTextEffect` in `ispa-tech/element-blade`): a headline whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword. The full text is real text in the server HTML and is never hidden by a bare class; an element already on screen (the LCP headline) is shown at once and only an element below the fold waits for its reveal; every motion class is behind the expressive variant. The rotating keyword is off by default and has a pause button when it runs; it never runs under reduced motion. Core gains `createRotator`; Vue gains the `useReveal` composable.
- 7cb51a5: New `i-toc` (and `<x-ispa::toc>`, `ispaToc` in `ispa-tech/element-blade`): a table of contents of real links to the headings of a long page. The heading being read gets `aria-current="location"`, a click scrolls and updates the address bar, and under 1024px the list sits behind a button (without JavaScript it stays open). Core gains `observeHeadings`.

### Patch Changes

- 9335c54: Segmented, pricing-toggle and upload no longer animate a size. The segmented indicator and the pricing-toggle highlight take their new width or height at once and play the change with `scale` from their start edge (`moveIndicator` in core, a FLIP move), so only `translate` and `scale` animate; at rest the scale is 1 and they look as before. The upload progress fill slides by `translate` like `i-progress`, mirrored right to left. Blade views follow (`ispa-tech/element-blade`).

## 2026.12.0

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 651b04c: Add `observeReveal`: calls back when an element scrolls into the viewport, and at once when it is already on screen, under reduced motion, or where IntersectionObserver is missing.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.
- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

### Patch Changes

- d06d10a: Floating panels (popconfirm, tooltip, select and auto-complete lists) write their position as `!important`, so a page built with Tailwind's `important` mode no longer pins them to the top-left corner.
- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.

## 2.0.0-next.6

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.

## 2.0.0-next.5

### Patch Changes

- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.

## 2.0.0-next.4

### Patch Changes

- d06d10a: Floating panels (popconfirm, tooltip, select and auto-complete lists) write their position as `!important`, so a page built with Tailwind's `important` mode no longer pins them to the top-left corner.

## 2.0.0-next.3

### Minor Changes

- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.

## 2.0.0-next.2

### Minor Changes

- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 651b04c: Add `observeReveal`: calls back when an element scrolls into the viewport, and at once when it is already on screen, under reduced motion, or where IntersectionObserver is missing.
- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

## 2.0.0-next.1

### Minor Changes

- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.

### Patch Changes

- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
