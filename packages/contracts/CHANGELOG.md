# @ispa-tech/element-contracts

## 2026.12.28

### Patch Changes

- 01f8daa: **Blade form**: `$ispaErrors(errors, { sent })` shows the errors of a Laravel 422 answer at their form items when a page sends the form with a script. It moves the focus to the first one, takes a message away when its field changes, and gives back what it could not show. The errors after a redirect work as before.
- 83d62ea: **Blade select**: `remote` takes its options from a server, for lists that are too long for a page. It searches while a person types, adds further pages at the end of the list, keeps the label of a chosen value in an edit form and after a refused request, and says when a request failed. It reads the answer of a Laravel paginator as it is; `remote-map` names other keys.
- 6647579: **Date picker, range picker** (Vue, React, Blade): `inputFormats` (`input-formats`) lists other formats that a person may type, such as `D/M/YYYY` in a field that shows `31 Dec 2026`. The field keeps showing `format`. A text that two of the formats read as two different dates is refused, not guessed. Without the prop nothing changes.
- 166c6bc: **React form**: the hook `useIspaForm` holds the typed values of a form, runs the rules or a check of the page, shows the messages at their items, moves the focus to the first one, sends once at a time, places the errors of a server, and resets. A message stays with its row when rows move, and a late answer never lands on a newer value.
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
- 43acf51: The month and year buttons in the head of a calendar are named after what they show ("December", "2026"), and so is the grid below them. "Choose a month" and "Choose a year" are their description. In Vue, React, HTML and Blade.
- 1ccaad8: `x-ispa-confirm` also takes an object with the options of `$ispaConfirm`: `x-ispa-confirm.danger="{ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete' }"`. A string works as before. A `confirmText` that is a number no longer stops the dialog from opening.
- 5accc35: A tap on a toast or a notification no longer holds it for ever on a touch screen. Only a mouse or a pen over it stops its clock, and the focus as before. In Vue, React and Blade.

## 2026.12.26

### Minor Changes

- af60899: Tree whose children load later: `parentKeys` gives the parent of each checked key that is not loaded. The parent then shows as half checked, and clearing it takes the key away. Without it such a key stays checked, as before: in a tree of permissions, a right that the person cleared with its parent was sent again. `data-unplaced` on the tree, and `unplacedKeys` in the `check` event of Vue and React, now say that such keys are there. In `<ispa-tree>` a hidden input with `data-part="unloaded"` in an item holds such a key. Blade has the prop `parent-keys`, which takes `pluck('parent_id', 'id')`, and its `check` event has the keys that are not loaded also without a `name`.

### Patch Changes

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
- 06439d0: The contract of the form has a table of the ways to submit (a click, Enter, `requestSubmit()`, `novalidate`, `formnovalidate`, `form.submit()`) with what each one skips. The contracts of the button, the upload, the number field and the date picker no longer treat `formnovalidate` and `form.submit()` as the same.
- dfa244e: `validate()` of a form no longer resolves with the value before while the focused field holds text that stands for another one: a number out of its limits, a text that is no number, a colour that was not taken yet, or a tag that was not entered. It rejects with an entry for the field and leaves the text as it is typed. A submit reads such text first, as before.
- e373e1a: A name is found and compared by its letters and not by how their marks are stored. "Đặng" finds a name that is stored with its marks apart (NFD), in the select, the auto-complete and the cascader of Vue and Blade. `confirmText` accepts the same name in the other form, `optionsFor` takes a text that the server gave back in another form, and the character count of the Svelte and Astro input and textarea counts such a letter once. The text itself is passed on as it was typed.

## 2026.12.25

### Patch Changes

- 1336732: Blade: `form-key` on `<x-ispa::form>` keeps forms with the same field names apart: after a refused request only the form that was sent shows its errors and its old input. `error-bag` names the error bag to read. `@ispaCell('key') ... @endIspaCell` in `<x-ispa::table>` draws the cells of a column with any Blade, with `$record`, `$value` and `$index`. Outside the tag of the table it is an error. A column without a `title` no longer throws. The contract of the number field says what `min` and `max` do to a typed value in each adapter.
- c9e5df5: A form that is refused goes to its first field in error also when that field is in a closed panel or in a tab that is not shown: the panel or the tab opens and the field takes the focus. When another field in error can be seen, that one takes the focus as before and nothing opens.
- a1c14a7: **The date and time pickers no longer send a value that nobody chose.**
  
  - A day that `disabledDate` blocks is refused by **OK** and by Enter in the other field too. The panel opens on today, so **OK** could take a blocked today. HTML, Astro and Svelte refuse a day outside `min` and `max` in the same way, chosen or typed, also with `novalidate` and for a quarter or a year.
  - An end of a range that the page disabled keeps its value. It was swapped with an earlier typed end, and cleared by a new start. A pair in the wrong order is now refused with "The end is before the start".
  - React: `requestSubmit()` straight after a choice, from an effect, a transition or a handler that sets the state later, waits until the page has rendered the new value.
  - A time without a date (`02:30`) is sent as it is written on the day of a clock change too. Alpine and Blade sent 03:30.
  - `DD/MM/YYYY` takes the day on which the clocks change at midnight, as in Beirut, Cairo and Santiago. It was refused as a day that does not exist.
  - HTML, Astro and Svelte: a pair of times that the page wrote in the wrong order is marked and sent, as in the other packages. It was left out of the form without a word.
  - A change to another window while a choice is being made no longer reads the field as left.
  - A press on Save that waits for the page to render the new value is no longer lost: the browser ignored the second submit while it was still handling the press.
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
- 4d41bc3: `confirm` takes `afterClose`, with the meaning it has in Vue: it is called once after the dialog has closed and has given the focus back, whatever closed it.
- 2d88db8: `ISelect` can search on a server: `onSearch` reports the typed text, `filterOption={false}` leaves the filter to the server, and `optionsFor` names the text that `options` answer, so that the result of an older search cannot be chosen. A chosen value keeps its label when a later answer does not hold it. Without these props the field works as before.
- 2d88db8: In Vue and Blade, an option with a description takes its accessible name from what it shows: "Binh Tran binh.tran". Before, an `aria-label` put a comma between the two, so that the name was not the text on screen. A test that finds such an option by its exact name needs the name without the comma.
- 2d88db8: A field whose options come from a server no longer offers the options of an older search as the result of the new one. Before, a person who typed new text and pressed Enter before the answer came chose the first result of the old text. This applies to `ISelect` with `filterOption` set to `false`, and to `IAutoComplete` of Vue: after new text nothing is active until new options come, and while `loading` is on with the old options they stay in sight but cannot be chosen.
  
  New and optional: `optionsFor`, the text that `options` answer. With it the field also knows an answer that comes late, a request that failed and the time before a request is sent. A page that sets it should set it together with the options.
  
  A chosen value keeps its label when a later answer does not hold it.
- 7e0f77c: A select with `mode="tags"` no longer loses a tag that was typed and not entered. The text becomes a tag when the person leaves the field, with Tab or with a press elsewhere, and in a submit that leaves the focus in the field. Blade gets this through `element-alpine`.
  
  This changes what leaving the field does: before, the text was dropped without a word. Escape drops it, as before. A tag that is chosen already is not added twice, and the name of a disabled option is still dropped. In `mode="multiple"` the text is only a search and is dropped as before.
- 4fc8d1f: A theme chosen in one tab is shown in the other open tabs of the site. A switch that follows the system no longer stores its own `system` over the choice made in another tab. `element-core` has a new function `showTheme`, which shows a theme and stores nothing.
- dd2df98: The messages of the toast (`IToast` in Vue and React, `x-ispa::toast` in Blade) are in a landmark while there are any: a region named "Messages" ("Thông báo" in Vietnamese). Before, their buttons were outside every landmark. The announcements are as before.

## 2026.12.24

### Minor Changes

- a9788ae: `confirm()` and `Modal.confirm|info|success|warning|error` take `afterClose`: it runs once after the dialog has closed and the page can take the focus, so a page can move the focus when the button that opened the dialog is gone.
- 74c7794: Pagination: `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page. `ITable` takes it in its `pagination`. The defaults do not change: `item` in Vue, `page` in React, Svelte, React Native and Flutter (`IPaginationKeep`). `element-core` exports the rule as `pageAfterResize`.
- 928c4e6: `IResult` takes `headingLevel`, 1 to 6, for the heading of its title. The default is still 2, and the look does not change.

### Patch Changes

- 8a177dc: A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.
  
  Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.
- f3c0673: After a refused submit `IForm` focuses the first field in error, in the order of the page, that can take the focus. A field that appeared later above the others was passed over before.
- ebcfc00: `IForm` has two new methods. `setFieldErrors(errors, values?)` puts errors that no rule found, such as those of a Laravel 422 answer, at their fields, also nested ones and rows of a list. Pass the object that `finish` gave as `values`: errors that came too late, because the field was edited, its row or record is another one, or the form was submitted again or reset, are then returned in `stale` and not shown. The form knows another record in the same model by its `id`; a page without one calls `resetFields()` before it writes the next record. Errors that belong to no field are returned in `unknown`. An error goes when its value changes or its row leaves, and never holds up the next submit. The object that `validate()` gives is not accepted as `values`. `getFieldErrors()` tells which fields show an error, and whether a rule or `setFieldErrors` gave it. The types `FieldErrors`, `FieldErrorsResult` and `ShownFieldError` are exported.
- c9e513e: A date or time that is typed keeps the part of the value that the format does not show: the year of `D MMM` or `DD/MM`, the day of a time. Before, today's took its place, so `6 May` typed over a date in 2024 became a date of this year. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- 6d3ce39: Blade pagination: a new page size goes to page 1. It kept the old page before, so an application that did not limit the page asked for one past the end and showed an empty list. `keep-on-resize="page"` keeps the number of the page while that page exists, and `keep-on-resize="item"` goes to the page of the first item on screen.
- b6d5652: The pickers read the month names that they write: with `format="D MMM YYYY"` a typed `16 jan 2026` is a date, in the locale of the field and in any case. Before, every typed text in such a format was refused. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- a1567e8: **A form with text that a picker cannot accept is no longer sent.** `IDatePicker`, `IRangePicker`, `ITimePicker` and `ITimeRangePicker` showed an error for `31/02/2027`, but the model kept the old date and the form sent it as if it were what the person typed. Now:
  
  - `IForm` refuses the submit and `validate()`: `finishFailed` names the item with the reason, and the field gets the focus. This also happens without any rule on the item. In a form that the browser sends, the input carries the reason as its custom validity.
  - The model still keeps the last accepted value. The refusal ends when the text is corrected, emptied, dropped with Escape or a reset, or replaced by a choice in the panel or by the page.
  - A range with only one end typed or with one end emptied, and a typed time range with the end before the start, are refused in the same way. An empty end that the page disabled is not missing: the pair is committed with `null` for it.
  - `validate()` also asks a picker in an item without a name; its entry in `errorFields` then has the name `[]`.
  - A submit while the panel of a range is open sends the pair that the fields show, and a date that is still being typed when a script submits a form of the browser is sent, not the one before.
  - The new event `textError` gives the reason, and an empty string when it ends, for a page that saves without a form.
  
  Other visible changes: **a press outside no longer drops typed text**, it reads it as leaving the field does (a choice in the panel without **OK** is still dropped); **OK** takes text that was typed after the last choice; Escape in the closed field brings the value back; a typed end does not commit with the old value of a refused end; after a reset by the browser the field shows its value. Text that is being typed stays when the page renders the same value again, and goes when the page disables the picker. A typed week, which cannot be read, says to choose it in the calendar and no longer names a format. The message no longer moves a button away from under the press that made it appear.
  
  A page with its own translations adds three texts: `ispa.datepicker.choose` ("Choose it in the calendar"), `ispa.rangepicker.incomplete` ("Enter both dates") and `ispa.timepicker.incomplete` ("Enter both times").
- 561d059: A date or time that is typed keeps the part of the value that the format does not show. With `format="D MMM"` or `DD/MM`, `6 May` typed over a date in 2024 stays in 2024, and `ITimePicker` keeps the day of a `Date` value. Before, the year or the day of today took its place. Without a value it is still today's. In Vue the text of an end of a range, typed again after a slip, also keeps the time that the field does not show.
- 9a32955: React has the confirm dialog: put one `<IConfirm />` near the root and call `confirm({ title: 'Delete this post?', okType: 'danger', onOk: () => remove(id) })` from anywhere. OK is busy while the promise of `onOk` runs, a rejection keeps the dialog open, and `confirmText` asks for a text first. The styles are in `@ispa-tech/element-css/confirm.css`. `element.css` of `element-html` contains them too.
- 30e4593: Modal: `okType` draws OK as `primary` (as before), `danger` (filled red) or `default` (plain). A dialog that deletes something no longer needs its own `footer` for a red button.
- 01f4b0e: A date or time that is typed into `IDatePicker`, `IRangePicker`, `ITimePicker` or `ITimeRangePicker` keeps the part of the value that the format does not show: the year of `D MMM` or `DD/MM`, the day of a time. Before, today's took its place, so `6 May` typed over a date in 2024 became a date of this year. Without a value it is still today's.
- 2fbf148: Table: a column takes `sortOrder` (`ascend`, `descend` or `null`), so that the page keeps the order, and `defaultSortOrder` for the order at the start. With `sortOrder` a press on a header calls `onChange` with the next order and changes nothing by itself. A table without the two works as before.
- 34cf6a0: React has the theme switch: `<IThemeSwitch />` for light, dark and system, and `variant="toggle"` for one button. The choice is kept in the browser and shared by every switch on the page. The styles are in `@ispa-tech/element-css/theme-switch.css`. `element.css` of `element-html` contains them too.
- de4df31: React has the toast: put one `<IToast />` near the root and call `message.success('Saved')`, `error`, `warning`, `info` or `loading` from anywhere, with the same arguments, keys, counting and Undo button as in Vue. While a modal dialog is open the messages show over it and can be used. The styles are in `@ispa-tech/element-css/toast.css`. `element.css` of `element-html` contains them too.
- a6a2b7d: The documentation shows how a React page checks a form with `validateValue` of `@ispa-tech/element-core`: on blur, on submit with the focus on the first error, and with an error from the server.
- 41a7dc8: Component registry: the mapping between the adapters covers 23 more components, 53 in all: action bar, auto-complete, avatar, back to top, badge, card, checkbox group, chip group, collapse, descriptions, empty, popover, progress, rate, result, segmented, skeleton, slider, spin, stat strip, stat tile, steps and timeline. The tree says for each adapter whether a key is a number or a text.
- 9714a87: Component registry: `checks` compares more with the packed packages. Astro has checks for the first time: names, types, required props and defaults of its components. For HTML, Astro and Blade the names in the `detail` of an event, and whether it can be prevented, are compared with events that were caught (`sent`). A default that an entry of React or Svelte leaves out, and a missing member of a custom element, are now found. Corrected: `IStatStripItem` of the Astro stat strip was given as `any`.
- af0dc44: Component registry: checkbox group, chip group, empty, input number, popover and radio group have a runnable example in each of the six adapters.
- bb77c56: The registry lists the functions that the React package gives beside a component, such as `confirm`, `message` and `useToast`, as it does for Vue.

## 2026.12.23

### Patch Changes

- 85be846: `IFormItem` outside an `IForm` ties its label to its control: the control gets a generated id, the same on the server and after hydration, or keeps its own. Several controls in one item are a group named by the label, so the label never names the wrong one; with a `name`, the label still points at the first control. Items inside a form are as before.
- 0053643: Pagination: the contract says what a new page size does to the page in each adapter. It said that every adapter keeps the first item on screen, which only Vue does. It also says what a server has to do with a page past the end.
- 27cf652: Component registry: `checks` (new) says for each entry which facts behind the names an independent check compared with the packed package, how, and which names it had to leave out: types, required props, defaults, two-way bindings, event and slot signatures, exposed members, importable types, deprecated props and the stylesheet. `states.props` of Blade and `states.models` of Vue, React and Svelte can now be `verified`. Corrected: the `day` slot of the Vue calendar hands over `inMonth` and `isToday`, and types are read with the compiler options of the packages, so `focus` of the two range pickers and an event of the collapse have their exact type.
- 7e11c2d: Component registry: four corrections. `contract.adapter_notes` leaves out a paragraph that names the package only to compare another one with it. `api.native_props` (new) lists a native attribute that shares a name with a contract prop and takes another kind of value, such as `title` of the React, Svelte and Astro skeleton; the contract prop is now in `api.missing.props` instead of `api.inherited`. A default no longer names a private constant. The Blade pricing toggle has its usage comment instead of the licence line.
- f609587: Component registry: `signatures.importable` says for each type in `signatures.types` whether the package of the adapter exports it (`true`, `false`, or `unknown` where the package has another thing of that name). No other field changed for it.
- 098e28d: Component registry: the mapping between the adapters now covers 30 components instead of 14. New are alert, breadcrumb, dropdown, input number, menu, menu item, radio, radio group, tabs, tag, textarea, time picker, time range picker, tooltip, tree and upload; the table says which adapters can choose one row at a time and lock a row. `autoSwap` of the time range picker is `partial`: left out, only Vue refuses an end before the start; the other packages swap the two.

## 2026.12.22

### Patch Changes

- 7b8b9ec: Documentation corrections. The Vue README has the install command. The Svelte and Astro READMEs no longer say that their props have the names of the React package, and name the differences of the table, the form item and the modal. The button contract says which adapters draw an unknown variant as `gray` and which as `default`.
- 538a4d1: The component registry covers all 118 components in the six web adapters, and each entry says how far it can be trusted.
  
  **Where to start.** `registry/catalog.json` is new and is the file to read first: every component by group with the adapters that have it, and the install commands and the setup of each package, quoted from the README files. A reader that knows the component opens `registry/<adapter>/<component>.json` directly, which has every fact on its own. `registry/lookup.json` leads from an export, a tag, a class, a function, an antd name, a state or a role to the component. `registry/groups.json` has the groups in the order of a menu. `index.json` keeps its shape. `registry-entry.schema.json` describes a detail file.
  
  **What an entry has now.** `signatures`: the type, the default and the comment of each prop, the signature of each event or the arguments at the places that raise it, what a slot hands over, what a component exposes, its two-way bindings, the functions beside it, and `not_read` for what could not be read. `states`: for each group whether an independent check compared it with the packed packages (`verified`), the generator alone read it (`extracted`), or it is `partial`, `unknown`, `unsupported` or `not_applicable`. `mapping`: for fourteen components (button, checkbox, date picker, drawer, form, form item, input, modal, pagination, popconfirm, range picker, select, switch, table) how each concept of the contract is said in the adapter, with the lines that show it. `examples`: which code a test runs, which pages are in the repository only, and which code a text shows. Also `script`, `setup`, `adapters`, `api.unknown`, `api.native_handlers` and `names_of`.
  
  **Corrected.** Every field of an older entry is still there, but some values were wrong and changed. The events of the plain HTML, Astro and Blade entries are now those that their scripts raise, also through a helper or a shared frame. `api.missing.events` lists no event any more that the adapter has under its own name or takes from the browser. `api.missing.slots` lists no slot any more that a component has: the slots of a Vue child that its parent draws (`tab` of the tab panel, `header` and `extra` of the collapse panel, `label` of the descriptions item), the named slots of the Blade popover, popconfirm and tree, and `indicator` of the Astro spin. A slot that the source leaves open is in `api.unknown.slots`, and its group is `partial`. The import of a plain HTML component whose class a script answers names the script. `useForm` is in the exports of the form.

## 2026.12.21

### Patch Changes

- 0ed9ec0: The action bar contract no longer lists an `update:modelValue` event: no adapter ever sent one, and the bar never changes `modelValue` itself. Nothing changes at run time. `v-model` on the Vue `i-action-bar` stays valid.
- afcc251: New file `adapter-status.json`, with its schema `adapter-status.schema.json`: the implementation, the closeness to the contract and the release state of a component in one adapter. It is separate from the contracts, so a reader of them is not affected. It lists ten components so far; nothing is `stable` or `full`, and no maintainer is named.
- f0c235e: The `embed` contract now says how Blade differs: its released default shows the YouTube picture, and a page opts out with `youtube-poster` set to false on the tag or with the site setting `ispa-element.embed.youtube_poster`. No default changes. `ispa-tech/element-blade` is released by version tag, not by this changeset.
- 71aef7c: The contracts say three things the components already do: a popconfirm whose confirm was rejected puts the focus back on the button it started on (Cancel for a destructive action); dialogs over one another return the focus to the control of the page that opened the first one, in whatever order they close; and a typed end of a range that is out of order with an end that was not changed waits until the other end is typed or the focus leaves the control, in the date and in the time range picker. Also written down: where the focus goes when the control that opened a dialog is gone or cannot take it, and that a loading switch keeps the focus.
- af1d538: The contract of the form says what happens when a submit overlaps a `validate()`, a newer submit, a reset or the removal of the form, which values `finish` and `finishFailed` carry, when a submit checks every field again, that `validate()` resolves with the values of the model at that moment, what a validator receives, how often a submit repeats its rules, that the page must show a message for a `finishFailed` with `outOfDate: true`, what the form cannot see, which cycles of validations the form stops, and that the request after `finish` belongs to the page. The registry leaves out a Vue prop that its source marks as `@internal`.
- 7815db0: The contract of the modal says that the focus returns to the control that opened the dialog, not to whatever had the focus before, what happens when that control cannot take it, that the focus stays in the dialog on top, and that the dialogs under it are `inert`. The drawer and the confirm refer to it.
- f505201: The registry of the eight core components can be written as files and ships with the package in `registry/`: a small `index.json` (which adapter has which component, how to install each adapter) and one `<adapter>/<component>.json` with the import line, the adapter's own names for props, events and slots, and what it lacks. New commands: `contracts registry --dir <dir>`, `--check <dir>` (fails when the stored files are out of date) and `--manifest <file>` (versions, commit and a hash of each file).
- ffb621d: The contracts of list, list-item, card, segmented, chip-group, date-picker, time-picker, lightbox and spin say what the Flutter package draws and where it differs from the web.
- 1a7de77: The component registry now covers `tag`, and each entry carries an example that the package's own tests run, the `variant` names of the button that draw the same, the values a package does not draw, and what the contract says about that package. The packed package ships `registry/` with `registry-manifest.json` (package versions, source commit, a hash of each file), exported as `@ispa-tech/element-contracts/registry/*` and `/registry-manifest.json`.
- bf9e4b8: The contracts no longer ask for `aria-required` on a checkbox group or a chip group: ARIA does not allow it on `group`, and no adapter set it. They now say what each adapter does with a required form item. Nothing changes at run time.

## 2026.12.19

First stable release under the shared CalVer number; no change since 2026.12.18.

## 2026.12.18

### Patch Changes

- 53c5415: Draft registry: it now lists each adapter's own prop, event and slot names, says when an adapter has no such component, and gives `Modal` and `Form` as objects with their members.
- 313fb62: A contract can list its deprecations (`deprecated: [{ prop, value?, replacement, since? }]`); the button contract records `variant="danger"`, replaced by the `danger` prop. In the repository, `contracts registry` prints a first machine-readable registry for eight components, built from the contracts and the adapter sources. It is a draft and is not part of the published package.
- 52f3ace: Two forms on one page no longer share a field id.
  
  A list filter and an edit dialog that both have a field `email` gave both controls the id `form_item_email`, so a click on the second label focused the field of the first form and a screen reader read the wrong label. The first item now keeps the plain id and a later one gets a suffix of its own. Nothing changes for a page with one form, or for forms that have a `name`: give each form a `name` when a page or a test selects a field by its id.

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

- 14421fd: A button that uses `done` or `doneFor` and has no icon is as wide as its label, like every other button. It grows smoothly when the spinner or the check appears, and shrinks again afterwards. Before, it kept an empty place for the icon, so the label stood off centre. A button with an icon of its own keeps one width in every state, as before. The same change is in the Blade package.
- f266767: A drawer slides in from the edge it is on, on every platform. On the right and at the bottom the slide was missing: opening moves the focus into the panel while that is still off the screen, and the browser scrolled the dark area to it, so the panel stood in its place from the start. The slide is now also there without `data-motion="expressive"`, and the panel stays solid while only the dark area fades in. The same change is in the Blade package.

## 2026.12.15

### Patch Changes

- 2ac660b: The contracts carry no credit lines any more. `CREDITS.md` in the repository names the projects the library takes ideas or code from, and https://element.ispa.tech/en/credits is the page for readers. The examples in the prose are in English.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

### Patch Changes

- 143b54f: `IIcon` draws its `svg` itself and no longer needs `@jamescoyle/vue-icon`. The package was an optional peer that every page loaded: without it the build passed and the page stayed empty. The props and the look are the same.
  
  You can uninstall `@jamescoyle/vue-icon` if your own code does not use it. Vitest no longer needs a `server.deps.inline` setting for the icons.

## 2026.12.12

### Patch Changes

- 94d7a0c: Avatar group, in Vue and Blade: the next avatar no longer covers the second initial. The avatars overlap by 4px, or 2px when `small` (it was 8px), and the initials are a little smaller than in an avatar alone. A row is therefore a few pixels wider.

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

### Patch Changes

- fa31056: Fixed: the sliding line under the chosen tab of `tabs` (expressive layer) now matches the tab at every display scale. It was a 1px line stretched to the tab's width, and the browser rounds that 1px to whole screen pixels, so the line came out about 20% short at 125% display scale and about 34% long at 150%. The line now has the tab's real width and the scale only plays the change, as in `segmented`. The Blade `tabs` view changes with it: update the Alpine package and the Blade package together.

## 2026.12.9

### Patch Changes

- 7b349a9: Fixed: turning on reduced motion while a page is open now stops automatic movement at once. Before, the carousel autoplay and the rotation of `banner`, `tabs` autoplay and the `text-effect` keyword read the OS setting only when they started, so they kept moving. `createRotator` and `createCarousel` now read the setting at every step: while reduced motion is on they hold still, and they continue when it is turned off. The pause the person chose is kept. CSS loops (ticker, logo marquee) already followed the setting live.

## 2026.12.8

### Minor Changes

- dbb8fb2: The ticker (`i-ticker`, `<x-ispa::ticker>`) now moves at a steady pace: the new `speed` prop (pixels a second, default 60) sets how long one loop lasts from the measured width of the line, so a line of twenty items no longer runs three times faster than a line of three. `duration` now defaults to 0 and, when set above 0, replaces that measure. Core gains `marqueeSeconds(copyWidth, speed)`. Fixed: the `duration` of the ticker and of `i-logo-marquee` had no effect and every loop took 40s, because the tokens resolved `--animate-marquee` once on `:root`; it now sits in an `@theme inline` block and is read on the track.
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
- cb247d6: New `i-avatar-group` (and `<x-ispa::avatar-group>` in `ispa-tech/element-blade`): a row of overlapping avatars for the people on a task or a thread. Each avatar is named after the person and shows the picture or the initials; beyond `max` one "+N" chip ends the row, named with the count and the hidden names, which its `title` lists as well. The row is a named `group`. In Blade the default slot also takes `<x-ispa::avatar>` elements.
- b5f5184: New `i-chip-group` (and `<x-ispa::chip-group>` in `ispa-tech/element-blade`): a set of pills to pick one value or several, such as a category filter. The chips are native radios or checkboxes, so a plain GET form sends `type[]=a&type[]=b` (or one value) with script off. A chosen chip shows a check mark, not only a colour. Options take an optional `count` and `disabled`; `size="sm"` keeps a 44px hit area, `wrap` off gives one row that scrolls sideways with scroll snap, and `autoSubmit` submits the closest form on a change.
- 24866c8: `i-countdown` and `<x-ispa::countdown>` take `look="flip"`: each unit is a taller card with two `tabular-nums` digits, a hairline across the middle and the unit word below. The card keeps its size before the script runs and in the ended state, and the accessible text is unchanged (the cards stay `aria-hidden`). Under the expressive preset only the digit that changed turns in with `rotateX` and a perspective over 300ms (transform and opacity); calm and reduced motion change it at once. New token `--animate-flip`. The default look renders exactly as before.
- 7655864: New `i-embed` (and `<x-ispa::embed>`, `ispaEmbed` in `ispa-tech/element-blade`): a video, a map or any `https:` page in a frame that keeps its box. A video or a map shows a poster (a neutral panel for a map) and one button first, and loads nothing from the third party until the visitor presses it; the frame then takes the same box and the focus. Without JavaScript the button is a link to the original address. Every frame has a `title`, falling back to the provider string. Core gains `parseEmbed` (YouTube watch, short, live, shorts and embed addresses, Vimeo page addresses, Google Maps embed addresses), `embedFrameSrc`, `youtubePoster` and `mapSearchLink`; Blade has the same reading in `IspaTech\Element\Blade\Embed`.
- 1af3e8d: `i-input-number` and `<x-ispa::input-number>` take `look="stepper"`: a minus button, the field and a plus button in one bordered row. The buttons are square, always visible and disabled at `min` and `max`; the text is centred and whole numbers (`precision` 0) open the numeric keypad. The row is 144px wide by default and fills a 320px column with `class="w-full"` at every size. Keyboard, clamping on leaving the field and `controls="false"` are unchanged, and the default look renders exactly as before. In Blade the buttons keep their room until Alpine starts them.
- 2250957: New `i-language-switch` (and `<x-ispa::language-switch>` in `ispa-tech/element-blade`): the languages of a page as real links, as a plain list or as a menu button on top of `dropdown`. The current language is marked with `aria-current` and is not a link; every link carries `hreflang` and `lang`. The menu button is named with its visible code first, so the name contains the text a visitor sees.
- d1b1201: Options of `i-select` and `<x-ispa::select>` take `description` (a second line) and `avatar` (an image URL, or an empty string for initials). In the list an option is a 48px row with a 24px round picture, the label and the description muted under it; the highlighted option is read as "label, description". The chosen value shows the label only, a tag in `multiple` and `tags` mode also shows a 16px avatar, and the default search also matches the label and the description, so typing a username finds the person. The Blade combobox (search, several values, tags) takes the same keys; its native single `<select>` shows the label only. Options without these keys render exactly as before.
- 8240a35: New `i-sortable-list` (and `<x-ispa::sortable-list>` with `<x-ispa::sortable-list.item>`, `ispaSortableList` in `ispa-tech/element-blade`): a list the visitor reorders with a handle. From the keyboard, Space or Enter on a handle picks the item up, the arrows, Home and End move it, Space or Enter drops it, Escape puts it back and Tab drops it and moves on; the focus stays on the handle and a live region announces every step. A pointer drag uses pointer capture and `touch-action: none`, with no auto-scroll. `update:modelValue` and `change` fire once, on the drop. In Blade the hidden `name[]` inputs move with the rows, so a plain form post sends the new order. Core gains `moveItem`, the `sortableKeys` reducer, `pointerTarget`, `slideOffset` and `startPointerSort`.
- 7df555d: New `i-ticker` (and `<x-ispa::ticker>`, `ispaTicker` in `ispa-tech/element-blade`): one line of short news items, with an optional leading chip, that scrolls slowly and replaces the obsolete `<marquee>` of a top bar. A pause button is always shown while the loop runs; the pointer over the line, focus on a link and a hidden tab pause it as well. The server HTML holds the first copy only; the script adds the second (`aria-hidden`, `inert`) and starts the loop. Under reduced motion, or with `autoplay` off, there is no loop and the line scrolls sideways by hand. Core gains `watchDocumentHidden`.
- 9a66761: New `i-toggle-button` (and `<x-ispa::toggle-button>`, `ispaToggleButton` in `ispa-tech/element-blade`): a like, save or favourite button that stays pressed or not. It is a real button with `aria-pressed` and a name that never changes; the icon (`heart`, `bookmark` or `star`) fills when pressed, and an optional `count` keeps its width. While `loading` is on, presses are ignored, the button is `aria-busy` and keeps the focus, so the page can run its save and revert on a failure. Under the expressive preset the icon pops and six dots fly outward when the button is switched on. Tokens gain the `toggle-pop` and `toggle-burst` animations.

## 2026.12.4

### Minor Changes

- a1d7c0c: `i-banner` and `<x-ispa::banner>` take `messages` (plain-text strings) and `interval`: two or more messages turn over one at a time, with previous, pause and next buttons. Rotation waits while the pointer is over the banner, while the focus is inside it and while the page is in the background, and never runs under reduced motion (then previous and next still work). Only the current message is visible and read; there is no live region while it rotates by itself, and a change made with the buttons is announced politely once. New strings `ispa.banner.pause`, `.play`, `.previous` and `.next`. A banner without `messages` is unchanged.
- b4f2532: `i-button` and `<x-ispa::button>` take `done`: a check icon takes the place of the icon (or the spinner), the button gets `data-state="done"` and the success tone of its variant, the label stays, and a visually hidden "Done" is added after it. `done-for` (milliseconds) makes the button ask to clear it with `update:done` (Vue) or clear itself with the new `ispaButtonDone` script (Blade: `x-on:click="show()"`). Passing `done` or `done-for` reserves a fixed icon slot, so the width is the same when idle, loading and done; without them the button renders exactly as before. The check grows in under the expressive motion preset (new `--animate-icon-pop` token). New string `ispa.button.done`.
- c091b58: `i-checkbox-group` and `<x-ispa::checkbox-group>` take `look="chip"`: each option is a pill, and a chosen pill fills with the primary colour and shows a tick. The native checkboxes stay in the page, hidden from the eye only, so labels, forms and the keyboard are unchanged. New `max` prop limits the choice: once that many are chosen the unchecked boxes are disabled and a polite live text says why. In Blade the new `ispaCheckboxGroup` script does the locking. New string `ispa.checkbox-group.max`.
- 69f5076: New `i-editable-text` (and `<x-ispa::editable-text>`, `ispaEditableText` in `ispa-tech/element-blade`): text that turns into a field when the visitor presses its pencil. Enter saves, Escape cancels and returns the focus to the pencil, and leaving the field saves only a changed text. An empty text is refused with a message, an unchanged one closes without a save. A save that takes time reports back with `done()`; `done('message')` keeps the field open with the typed text and shows the error, and never puts the old text back. Core gains `editOutcome`.
- a481a31: New `i-float-button` (and `<x-ispa::float-button>`, `ispaFloatButton` in `ispa-tech/element-blade`): round buttons fixed to the bottom corner for a call, a chat or an email, alone or behind one main button that opens them (`aria-expanded`, Escape, a press outside). The stack keeps clear of the device's safe area. It sets `--ispa-float-offset-end` or `--ispa-float-offset-start` on the page's root element, and `back-to-top` on the same side now sits above the stack instead of over it; without a float button nothing changes. Core gains `watchFloatOffset`.
- ce4021e: New `i-network-status` (and `<x-ispa::network-status>`, `ispaNetworkStatus` in `ispa-tech/element-blade`): a small bar that says when the connection is lost and, for 3 seconds, when it is back. It shows nothing while the page is online, and its `role="status"` element is already in the page so the first change is spoken. Core gains `watchNetwork` and `networkNotice`.
- 18530af: `i-radio-group` and `<x-ispa::radio-group>` take `option-type="card"`: each option is a bordered card with a radio dot, a bold label, a `description` under it and an optional right-aligned `extra` such as a price. The chosen card has a primary ring and a click anywhere on a card chooses it; the radios stay native, so the keyboard and forms are unchanged. New `cols` prop sets the columns from 640px up (one column below). Other option types render exactly as before.
- 0ac1d1f: New `i-read-more` (and `<x-ispa::read-more>`, `ispaReadMore` in `ispa-tech/element-blade`): a block of text cut to a number of lines, with a button that shows the rest and takes it back. The button exists only when the text is really cut off, and it is added or removed when the box is resized or the web fonts load. Its row is reserved until the first measurement, and without JavaScript the Blade view shows the whole text. Core gains `isClamped` and `watchClamp`.
- 6c38039: New `i-share-button` (and `<x-ispa::share-button>`, `ispaShareButton` in `ispa-tech/element-blade`): opens the share sheet of the device where the browser has the Web Share API (a closed sheet is silent), and otherwise a small menu of plain share links for Facebook, X, LinkedIn and email plus a copy-link item. The menu is a `<details>` in the server HTML, so the links work without JavaScript; it closes on Escape, on a press outside and when the focus leaves, and the arrow keys move between the items. Core gains `shareTargets`, `canNativeShare` and `nativeShare`.
- c047807: `i-text-effect` and `<x-ispa::text-effect>` take `effect="circle"`: the text laid around a circle with SVG `textPath`, as a badge or a seal, with `size` (width in px, default 120) and `speed` (`slow`, `normal` or `none`). The real text is in the page once, visually hidden, and the ring is hidden from assistive technology, so it is decorative only. The ring turns inside its box, only under the expressive motion preset and never under reduced motion; without the preset it is a still ring. Core gains `circleLayout`, `circleSpeed` and `CIRCLE_PATH`.

## 2026.12.3

### Minor Changes

- 4bcd35d: New `i-announcement-pill` (and `<x-ispa::announcement-pill>`): a small rounded link with a short "New" chip, one line of text and an arrow, for a release note above a page headline. The text is cut with an ellipsis on a narrow screen and the full text goes in `title` only while it is cut. Under `data-motion="expressive"` a light sheen crosses the pill twice and stops (new token `animate-pill-sheen`).
- 7125b02: New `i-code-block` (and `<x-ispa::code-block>`, `ispaCodeBlock` in `ispa-tech/element-blade`): a block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn). The panels share one grid cell, so the block keeps the height of the tallest and nothing below moves when the tab changes. Blocks with the same `group` share the chosen tab on the page and in `localStorage`. There is no syntax highlighting; a panel slot takes a site's own highlighted markup. Core gains `readCodeTab`, `chooseCodeTab` and `watchCodeTab`.
- f08ab11: The contract schema and the `Contract` type no longer have `replaces` and `also_replaces`, and the `Replaces` type is gone. A contract that still carries either field is now invalid. The migration mappings live in `@ispa-tech/element-codemod`.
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
- 1d18615: New `i-backdrop` (and `<x-ispa::backdrop>` in `ispa-tech/element-blade`): a decorative pattern behind a section, either a line grid, a dot grid or soft aurora colour, with an optional fade at the edges. It is drawn with CSS only. Under the expressive motion preset two beams travel along the grid and the aurora blobs drift (new `--animate-beam` and `--animate-aurora` tokens).
- d468e8d: `i-button` and `<x-ispa::button>` take a `glow` option for calls to action: a thin ring of light around an enabled button. It needs the expressive look preset, turns slowly under the expressive motion preset and stays still under reduced motion; without the presets the button renders exactly as before. New `--animate-spin-slow` token.
- 89d7745: `i-card` and `<x-ispa::card>` take a `spotlight` option: a soft light and a thin edge highlight that follow the mouse over the card. It shows only under the expressive motion preset, on a device with a mouse or trackpad, and never under reduced motion; without those the card looks exactly as before. New core helper `trackPointer(el)` keeps the pointer position in `--x` and `--y`, and a new Alpine data component `ispaSpotlight` uses it for Blade.
- d21496c: New `i-compare-slider` (and `<x-ispa::compare-slider>`, `ispaCompareSlider` in `ispa-tech/element-blade`): a before and after picture with a draggable divider. The divider is a native range input laid over the box, so the arrow keys, PageUp, PageDown, Home and End work and a screen reader announces a slider. `ratio` is required, as on `image`. Core gains `clampPercent`.
- 3a31f20: `confirm` (Vue) and `$ispaConfirm` (Alpine) take a `confirmText` option: the dialog asks the person to type that text in a field before OK works. The focus starts in the field, OK stays disabled until the trimmed input equals the trimmed text, and Enter in the field confirms only when it matches. The label is the new string `ispa.confirm.type-to-confirm` ("Type {text} to confirm"), which `<x-ispa::strings />` now writes for the page language. Without the option the dialog is exactly as before.
- 9daced7: New `i-password-strength` (and `<x-ispa::password-strength>`, `ispaPasswordStrength` in `ispa-tech/element-blade`): a four-segment meter and a checklist that show how strong the password in a field is. It only informs and never blocks the form. Core gains `checkPassword`, `defaultPasswordRules` and `passwordLevel`; Vietnamese letters with diacritics count as letters.
- 51a57e8: New `i-reading-progress` (and `<x-ispa::reading-progress>`, `ispaReadingProgress` in `ispa-tech/element-blade`): a thin decorative bar fixed to the top or bottom of the window that fills as the visitor reads down the page, or through one article given by a selector.
- e0eeb72: New `i-sticky-header` (and `<x-ispa::sticky-header>`, `ispaStickyHeader` in `ispa-tech/element-blade`): the frame for the site's header that slides away while the visitor scrolls down and comes back on the way up. Keyboard focus inside it, an open `<details>` or an expanded control keeps it shown, and without JavaScript it is a plain sticky header. Core gains `watchStickyHeader` and `stickyHeaderState`.
- e9db0b1: `i-tabs` and `<x-ispa::tabs>` take an `autoplay` option (and `interval`, default 6000 ms): the tabs move on by themselves, with a pause and play button after the tab bar and a thin timer under the chosen tab. A click or key press on the tab bar stops it for good, it waits while the pointer or the focus is in the panel and while the page is in the background, and it never runs under reduced motion. Without the option the tabs render exactly as before. New token `--animate-tab-timer`; the Alpine data component `ispaTabs` reads the same two options.
- 34e78b3: `i-timeline` and `<x-ispa::timeline>` take a `progress` option: under the expressive motion preset the line fills in the brand colour as the page is read, and each item lights up (`data-state="lit"`, otherwise `idle`) once its dot passes the middle of the screen; over the last half-screen of the page the line moves down so the last item always lights. Without the motion switch, under reduced motion and without JavaScript every item is lit and the line is full. Without the option the timeline renders exactly as before. New core helpers `timelineProgress` and `watchTimeline`, and a new Alpine data component `ispaTimeline` for Blade.
- 7ce1d0e: New `i-usage-meter` (and `<x-ispa::usage-meter>` in `ispa-tech/element-blade`): one bar split into labelled parts that shows how much of a limit is used, with a legend and a warning in words and an icon when the limit is near or reached. The track is a `meter`. The segments grow from the start edge under the expressive motion preset (new `--animate-grow-x` token).

## 2026.12.1

### Minor Changes

- 6e496ba: New `i-action-bar` (and `<x-ispa::action-bar>`, `ispaActionBar` in `ispa-tech/element-blade`): a bar pinned to the bottom of the window for "you have unsaved changes" or "{n} selected", with the page's own buttons in an `actions` slot. Closed it is `hidden` and `inert`; it never takes focus and ignores Escape. In Blade, send `ispa-action-bar` with `{ open, count }` to open, close or update it.
- 56314ec: New `i-banner` (and `<x-ispa::banner>`, `ispaBanner` in `ispa-tech/element-blade`): the shared frame for an announcement strip, a cookie or consent notice and a corner pop-up. It is fixed to the window, remembers a dismissal in local storage (optionally for a number of days) and never carries legal text of its own; the site supplies the words and the buttons. Core gains the banner storage helpers.
- a412723: New `i-breadcrumb` (and `<x-ispa::breadcrumb>` in `ispa-tech/element-blade`): a real ordered list of links with `aria-current` on the last item, a chevron or slash separator, wrapping at 320px, and an optional `BreadcrumbList` JSON-LD (`json-ld`, `base-url`), escaped so a label cannot close the script element.
- 111005e: New `i-carousel` and `i-carousel-item` (and `<x-ispa::carousel>`, `<x-ispa::carousel-item>`, `ispaCarousel` in `ispa-tech/element-blade`): a native scroll-snap strip with `perView` 1 to 3, arrows, dots, `loop`, `aspect` and `v-model`. Autoplay is off by default; when on, a pause button is always shown, and the carousel stops while hovered, focused or hidden and never starts under reduced motion. Core gains `createCarousel`.
- 75eb92c: New `i-command-palette` (and `<x-ispa::command-palette>`, `ispaCommandPalette` in `ispa-tech/element-blade`): a search box in a native dialog that finds a page or an action as you type and runs it with the keyboard. Ctrl or Cmd with K opens it (`hotkey` changes or turns that off), search ignores case and accents (`dao` finds "Đào tạo"), results can be grouped, and Escape gives the focus back. Core gains `foldText`, `filterCommands` and `matchesHotkey`.
- f972add: New `i-copy-button` (and `<x-ispa::copy-button>`, `ispaCopyButton` in `ispa-tech/element-blade`): a button that copies a `value` or the text of a `target` element, shows Copied with a check for a moment and announces it through a polite live region. It falls back to `execCommand('copy')` outside a secure context and, when both fail, shows a failed label and selects the target text. Core gains `copyText`.
- a7841d7: New `i-image` (and `<x-ispa::image>` with the `ispaImage` Alpine data in `ispa-tech/element-blade`): a picture whose box exists before the file arrives (`width` and `height`, or `ratio`; a missing size warns in Vue and throws in Blade), lazy by default and eager with `fetchpriority="high"` for the `priority` picture, a skeleton or blur placeholder that fades out under the expressive layer, an error fallback, and `srcset`/`sizes` passthrough. The picture itself is never hidden before it loads. Core gains `watchImage`, which also catches a picture that finished before the script started.
- 43e4593: New `i-lightbox` (and `<x-ispa::lightbox>`, `ispaLightbox` in `ispa-tech/element-blade`): a thumbnail grid whose thumbnails are real links to the full images, opening a native `<dialog>` with previous and next (wrapping), a counter, caption, swipe, zoom and Escape that returns focus to the thumbnail. The full file is requested only when it opens. Core gains `wrapIndex`, `nextZoom` and `swipeDirection`; Alpine exports `lockBodyScroll` from its dialog module.
- 460f1c1: New `i-logo-marquee` (and `<x-ispa::logo-marquee>`, `ispaMarquee` in `ispa-tech/element-blade`): customer logos as a wrapped static grid by default, or an endless slow loop with `autoplay`, always with a pause button, paused on hover and focus, off under reduced motion. The track is written twice (the copy is `aria-hidden` and `inert`) so it needs no measuring. Tokens gain `--animate-marquee`.
- 13bc28e: New `i-otp-input` (and `<x-ispa::otp-input>`, `ispaOtp` in `ispa-tech/element-blade`): one real field for a verification code, drawn as separate boxes. Typing, pasting ("12 34-56" gives `123456`), autofill from a text message and Backspace all work on that single field; `complete` fires once per finished code. Numeric or alphanumeric, optional masking, six boxes fit in 320px. Core gains `sanitizeOtp` and `activeCell`.
- a5de321: New `i-plan-compare` (and `<x-ispa::plan-compare>`, `ispaPlanCompare` in `ispa-tech/element-blade`): a real table that compares plans feature by feature, with grouped rows, a highlighted plan, a "Show differences only" switch and an optional seat calculator that totals `price + seatPrice × seats` for each plan. The table scrolls sideways inside its own labelled region, so a narrow screen never scrolls the page.
- 315343c: New `i-rating-summary` (and `<x-ispa::rating-summary>`, `ispaRatingSummary` in `ispa-tech/element-blade`): the average score, read-only stars, the review count and a bar for each star level. With `filterable` each row is a button that picks a star level (and clears it on a second press). Optional `AggregateRating` structured data through `jsonLd` and `itemReviewed`.
- 87e372b: New `i-testimonial` (and `<x-ispa::testimonial>` in `ispa-tech/element-blade`): a `figure` with the quote, the author and role as real text, an optional photo and read-only star rating, and optional `Review` structured data that is written only with `jsonLd`, `itemReviewed` and a rating above 0.
- f972add: New `i-text-effect` (and `<x-ispa::text-effect>`, `ispaTextEffect` in `ispa-tech/element-blade`): a headline whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword. The full text is real text in the server HTML and is never hidden by a bare class; an element already on screen (the LCP headline) is shown at once and only an element below the fold waits for its reveal; every motion class is behind the expressive variant. The rotating keyword is off by default and has a pause button when it runs; it never runs under reduced motion. Core gains `createRotator`; Vue gains the `useReveal` composable.
- 7cb51a5: New `i-toc` (and `<x-ispa::toc>`, `ispaToc` in `ispa-tech/element-blade`): a table of contents of real links to the headings of a long page. The heading being read gets `aria-current="location"`, a click scrolls and updates the address bar, and under 1024px the list sits behind a button (without JavaScript it stays open). Core gains `observeHeadings`.

## 2026.12.0

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- 462f134: `i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.
  
  `i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
- da970d4: New `i-tabs` (with `i-tab-panel`), `i-card`, `i-collapse` (with `i-collapse-panel`) and `i-descriptions` (with `i-descriptions-item`), with `replaces` blocks for their antd tags. Panels take their id from the Vue `key`, as antd's do. Tabs move with the arrow keys, Home and End on one tab stop; an accordion keeps one panel open; descriptions take a number or antd's responsive column object. Footprints follow antd 4.2.6.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.
- 27b0a03: Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.
  
  One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.
  
  Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.
- 190a4d6: New `i-modal` and `i-drawer` on a native modal dialog, with `replaces` blocks for `a-modal` and `a-drawer`. They keep antd's footprints (modal 520px wide, 100px from the top, 20px 24px padding; drawer 378px, header 16px 24px, body 24px), close on Escape and on the mask unless turned off, return the focus to the opener, stack when nested, and lock the page scroll once.
- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- 551bb6f: New `i-dropdown`, `i-menu` (with `i-menu-item` and `i-menu-divider`), `i-popover` and `i-pagination`, with `replaces` blocks for their antd tags. The dropdown opens on hover after 0.15s, on click or on the context menu, closes on an outside click, on Escape and after an item is chosen; the menu moves with the arrow keys, Home, End and type-ahead and reports `{ key, keyPath, domEvent }`; the pagination shows antd's page windows and emits `change(page, pageSize)`. Floating panels open inside an open dialog so a modal does not hide them.
- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.
- f6fe750: Add `i-result`, `i-progress` and `i-statistic`, with `replaces` blocks for `a-result`, `a-progress` and `a-statistic`. The alert, skeleton and switch take the ant-design props their pages use, and their contracts carry `replaces` blocks: `i-alert` gets `message`, `description`, `showIcon`, the `action` slot and `error` as a name for `danger`; `i-skeleton` gets `paragraph`, `title`, `rows` and `active`; `i-switch` gets `loading`.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.
- 0d40a7d: Add `i-tag`, `i-badge-count`, `i-divider` and `i-spin`, with `replaces` blocks for `a-tag`, `a-badge`, `a-divider` and `a-spin`.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

### Patch Changes

- a4a3382: A disabled primary button is grey, as Ant Design draws every disabled button (a loading one keeps its colour). New variants `solid-green`, `solid-cyan`, `solid-yellow`, `solid-indigo` (filled, white text) and `outline-green`, `outline-cyan` (white with a coloured edge that fills on hover) carry the admin's old colour buttons.
- 381fdcb: `i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.
- d10dac5: The `a-empty` contract maps `description` to the `title` of `i-empty`, so a migrated empty state shows its one message once. The codemod leaves an element alone, and reports it, when `<script setup>` binds a name Vue would render for the new tag (an `iAlert` helper next to `<i-alert>`).
- a2aeab2: The `xs` control size is 24px high, as Ant Design's small (it was 26px). Buttons, inputs, input-numbers, selects, auto-completes and radio buttons at `xs` now sit at the same height as the small controls they replace, and the pagination's page-size select matches the 24px pagination row. 24px is also the WCAG 2.2 minimum target size. The Blade `x-ispa::button` at `xs` gets the same height.
- 2dad2d4: The count contract describes the behavior on site pages (Alpine and Blade): a number below the fold counts up from zero when it scrolls into view.
- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 48f206e: A vertical form item's label is 22px tall, as in ant-design (it was 24px), so a vertical item is 62px with its control.
- bae8302: i-form and i-form-item take `labelSpacing` (`default` 8px, `tight` 4px, `none`) for the space under vertical labels, so the admin's tighter forms need no stylesheet rule.
- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- 011c208: `i-modal` gets `fullscreen`, `i-drawer` gets `headerStyle`, `maskStyle`, `contentWrapperStyle` and `rootClassName`, `i-collapse-panel` gets `forceRender`, and `i-popover` gets `overlayClassName`, `overlayStyle` and `overlayInnerStyle`. The codemod now maps these Ant Design props instead of reporting them.
- c8c9f8b: `Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
- 564c983: `i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.
- b53950d: A table column with `children` is a header group, as in ant-design: the group spans its columns over a second header row and the body draws the leaves.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.

## 2.0.0-next.12

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.

## 2.0.0-next.11

### Patch Changes

- 48f206e: A vertical form item's label is 22px tall, as in ant-design (it was 24px), so a vertical item is 62px with its control.

## 2.0.0-next.10

### Patch Changes

- b53950d: A table column with `children` is a header group, as in ant-design: the group spans its columns over a second header row and the body draws the leaves.

## 2.0.0-next.9

### Patch Changes

- bae8302: i-form and i-form-item take `labelSpacing` (`default` 8px, `tight` 4px, `none`) for the space under vertical labels, so the admin's tighter forms need no stylesheet rule.

## 2.0.0-next.8

### Patch Changes

- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.

## 2.0.0-next.7

### Patch Changes

- a4a3382: A disabled primary button is grey, as Ant Design draws every disabled button (a loading one keeps its colour). New variants `solid-green`, `solid-cyan`, `solid-yellow`, `solid-indigo` (filled, white text) and `outline-green`, `outline-cyan` (white with a coloured edge that fills on hover) carry the admin's old colour buttons.

## 2.0.0-next.6

### Patch Changes

- a2aeab2: The `xs` control size is 24px high, as Ant Design's small (it was 26px). Buttons, inputs, input-numbers, selects, auto-completes and radio buttons at `xs` now sit at the same height as the small controls they replace, and the pagination's page-size select matches the 24px pagination row. 24px is also the WCAG 2.2 minimum target size. The Blade `x-ispa::button` at `xs` gets the same height.
- 011c208: `i-modal` gets `fullscreen`, `i-drawer` gets `headerStyle`, `maskStyle`, `contentWrapperStyle` and `rootClassName`, `i-collapse-panel` gets `forceRender`, and `i-popover` gets `overlayClassName`, `overlayStyle` and `overlayInnerStyle`. The codemod now maps these Ant Design props instead of reporting them.

## 2.0.0-next.5

### Minor Changes

- da970d4: New `i-tabs` (with `i-tab-panel`), `i-card`, `i-collapse` (with `i-collapse-panel`) and `i-descriptions` (with `i-descriptions-item`), with `replaces` blocks for their antd tags. Panels take their id from the Vue `key`, as antd's do. Tabs move with the arrow keys, Home and End on one tab stop; an accordion keeps one panel open; descriptions take a number or antd's responsive column object. Footprints follow antd 4.2.6.
- 190a4d6: New `i-modal` and `i-drawer` on a native modal dialog, with `replaces` blocks for `a-modal` and `a-drawer`. They keep antd's footprints (modal 520px wide, 100px from the top, 20px 24px padding; drawer 378px, header 16px 24px, body 24px), close on Escape and on the mask unless turned off, return the focus to the opener, stack when nested, and lock the page scroll once.
- 551bb6f: New `i-dropdown`, `i-menu` (with `i-menu-item` and `i-menu-divider`), `i-popover` and `i-pagination`, with `replaces` blocks for their antd tags. The dropdown opens on hover after 0.15s, on click or on the context menu, closes on an outside click, on Escape and after an item is chosen; the menu moves with the arrow keys, Home, End and type-ahead and reports `{ key, keyPath, domEvent }`; the pagination shows antd's page windows and emits `change(page, pageSize)`. Floating panels open inside an open dialog so a modal does not hide them.

## 2.0.0-next.4

### Minor Changes

- 462f134: `i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.
  
  `i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
- 27b0a03: Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.
  
  One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.
  
  Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.

### Patch Changes

- 381fdcb: `i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.

## 2.0.0-next.3

### Patch Changes

- d10dac5: The `a-empty` contract maps `description` to the `title` of `i-empty`, so a migrated empty state shows its one message once. The codemod leaves an element alone, and reports it, when `<script setup>` binds a name Vue would render for the new tag (an `iAlert` helper next to `<i-alert>`).
- c8c9f8b: `Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
- 564c983: `i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.

## 2.0.0-next.2

### Minor Changes

- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.
- f6fe750: Add `i-result`, `i-progress` and `i-statistic`, with `replaces` blocks for `a-result`, `a-progress` and `a-statistic`. The alert, skeleton and switch take the ant-design props their pages use, and their contracts carry `replaces` blocks: `i-alert` gets `message`, `description`, `showIcon`, the `action` slot and `error` as a name for `danger`; `i-skeleton` gets `paragraph`, `title`, `rows` and `active`; `i-switch` gets `loading`.
- 0d40a7d: Add `i-tag`, `i-badge-count`, `i-divider` and `i-spin`, with `replaces` blocks for `a-tag`, `a-badge`, `a-divider` and `a-spin`.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

### Patch Changes

- 2dad2d4: The count contract describes the behavior on site pages (Alpine and Blade): a number below the fold counts up from zero when it scrolls into view.

## 2.0.0-next.1

### Minor Changes

- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.

### Patch Changes

- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
