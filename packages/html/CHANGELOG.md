# @ispa-tech/element-html

## 2026.12.28

### Patch Changes

- 0615612: Blade: a radio and a checkbox keep their focus ring next to `@tailwindcss/forms`, which Laravel Breeze installs. HTML: `<ispa-form>` shows a message that the page set with `setCustomValidity`, also on a field with `data-message`, and a pagination button with `aria-disabled="true"` does nothing.

## 2026.12.27

### Patch Changes

- 43acf51: The month and year buttons in the head of a calendar are named after what they show ("December", "2026"), and so is the grid below them. "Choose a month" and "Choose a year" are their description. In Vue, React, HTML and Blade.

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

- a1c14a7: **The date and time pickers no longer send a value that nobody chose.**
  
  - A day that `disabledDate` blocks is refused by **OK** and by Enter in the other field too. The panel opens on today, so **OK** could take a blocked today. HTML, Astro and Svelte refuse a day outside `min` and `max` in the same way, chosen or typed, also with `novalidate` and for a quarter or a year.
  - An end of a range that the page disabled keeps its value. It was swapped with an earlier typed end, and cleared by a new start. A pair in the wrong order is now refused with "The end is before the start".
  - React: `requestSubmit()` straight after a choice, from an effect, a transition or a handler that sets the state later, waits until the page has rendered the new value.
  - A time without a date (`02:30`) is sent as it is written on the day of a clock change too. Alpine and Blade sent 03:30.
  - `DD/MM/YYYY` takes the day on which the clocks change at midnight, as in Beirut, Cairo and Santiago. It was refused as a day that does not exist.
  - HTML, Astro and Svelte: a pair of times that the page wrote in the wrong order is marked and sent, as in the other packages. It was left out of the form without a word.
  - A change to another window while a choice is being made no longer reads the field as left.
  - A press on Save that waits for the page to render the new value is no longer lost: the browser ignored the second submit while it was still handling the press.

## 2026.12.24

### Minor Changes

- 8a177dc: A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.
  
  Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.

### Patch Changes

- c9e513e: A date or time that is typed keeps the part of the value that the format does not show: the year of `D MMM` or `DD/MM`, the day of a time. Before, today's took its place, so `6 May` typed over a date in 2024 became a date of this year. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- b6d5652: The pickers read the month names that they write: with `format="D MMM YYYY"` a typed `16 jan 2026` is a date, in the locale of the field and in any case. Before, every typed text in such a format was refused. Svelte and Astro get this through `element-html`, Blade through `element-alpine`.
- 9a32955: React has the confirm dialog: put one `<IConfirm />` near the root and call `confirm({ title: 'Delete this post?', okType: 'danger', onOk: () => remove(id) })` from anywhere. OK is busy while the promise of `onOk` runs, a rejection keeps the dialog open, and `confirmText` asks for a text first. The styles are in `@ispa-tech/element-css/confirm.css`. `element.css` of `element-html` contains them too.
- 34cf6a0: React has the theme switch: `<IThemeSwitch />` for light, dark and system, and `variant="toggle"` for one button. The choice is kept in the browser and shared by every switch on the page. The styles are in `@ispa-tech/element-css/theme-switch.css`. `element.css` of `element-html` contains them too.
- de4df31: React has the toast: put one `<IToast />` near the root and call `message.success('Saved')`, `error`, `warning`, `info` or `loading` from anywhere, with the same arguments, keys, counting and Undo button as in Vue. While a modal dialog is open the messages show over it and can be used. The styles are in `@ispa-tech/element-css/toast.css`. `element.css` of `element-html` contains them too.

## 2026.12.23

### Patch Changes

- 9c70532: The drawer keeps the end of its header free for the close button. What `extra` holds, and a long title, lay under the button before: the last action of `extra` could not be pressed. A drawer with a short title and no `extra` looks the same. Markup copied into an HTML page needs no change.

## 2026.12.22

First stable release under the shared CalVer number; no change since 2026.12.21.

## 2026.12.21

### Patch Changes

- 5393389: The open panel of a date or time picker (`<ispa-picker>`) no longer takes Escape while a modal dialog lies over it: the dialog closes first and the panel at the next Escape.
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
- 3544d7f: The date and time picker of plain HTML no longer looks up an element with an empty id when its field has no `list`. Firefox wrote a warning to the console each time such a picker opened.
- 2353242: `<ispa-popconfirm danger>`: the focus starts on Cancel, so a second Enter does not delete, as the contract says. It started on OK. After a rejected promise the focus goes back to the answer the panel started on. The Svelte and Astro `IPopconfirm` draw this tag and behave the same.
- 41ad0f9: `<ispa-popconfirm>`: when the promise given to `event.detail.wait()` rejects, the panel stays open, OK stops being busy and the focus goes back to the answer the panel started on (OK, or Cancel for a destructive question), so the person can try again, as the contract says. It used to close. The press of the button still goes on only when the promise fulfils. The Svelte and Astro `IPopconfirm` draw this tag and behave the same.
- 77a7af5: `<ispa-picker>` with two inputs, also in Svelte and Astro: a new range typed over an old one keeps both ends, dates or times, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old date took the place of the typed one. The first date now waits in its field for the second one; Escape in the open panel drops it, and leaving the control commits the pair in order.
- c176bbc: `<ispa-dialog>`: when a dialog closes together with, or under, another one, the focus goes back to the control of the page that opened the lower one, where the browser alone loses it. It also goes back when an open dialog is removed from the page. The Svelte and Astro modal and drawer draw this tag and behave the same.
- 2e24114: `<ispa-picker>` with two times takes `auto-swap` and `allow-overnight`. `auto-swap` swaps an end before the start and says "Swapped"; `auto-swap="false"` refuses the pair, marks the end with the reason, keeps the values of the native inputs and takes their `name` away until the pair is in order, so that the form sends neither end; `allow-overnight` keeps the pair and says "Next day". Without both attributes nothing changes: the two swap without a word.
- 66c7fd6: A time range with `autoSwap` false posts neither end while its fields show a pair that is refused. Before, the form sent the earlier pair and the server could not tell. This holds for `ispaTimePicker` (and `<x-ispa::time-range-picker>` of Blade), where the two hidden inputs are disabled for that time, and for `<ispa-picker>` (and `ITimeRangePicker` of Svelte and Astro), where the two native inputs lose their `name` for that time. A server that takes a missing field as "unchanged" should require both.

## 2026.12.19

First stable release under the shared CalVer number; no change since 2026.12.18.

## 2026.12.18

### Patch Changes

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

## 2026.12.16

First stable release under the shared CalVer number; no change since 2026.12.15.

## 2026.12.15

First stable release under the shared CalVer number; no change since 2026.12.14.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

First stable release under the shared CalVer number; no change since 2026.12.12.

## 2026.12.12

### Minor Changes

- 11f3657: New package `@ispa-tech/element-html`: Element for a page without a framework and without a build step, as one stylesheet and one script. It has every component of the React package.
  
  - Modal, drawer, popover and collapse are native elements that the script completes.
  - Select, date and time pickers, slider, segmented control, form, tabs, table, tree, lightbox, popconfirm, editable text and read more are tags around native elements. The native control holds the value and sends the usual `input` and `change` events, and it works without the script.
  - Tooltip, copy button, QR code, count and countdown are tags that draw themselves. The other components need the classes only.
  
  `@ispa-tech/element-css` has the files of the button, text field, text area, select, checkbox, radio, form item, tabs, table, pagination and modal.
