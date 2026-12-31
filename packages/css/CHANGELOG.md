# @ispa-tech/element-css

## 2026.12.28

### Patch Changes

- eaadda5: The compiled files build in a project with Tailwind 3. The margin of a button was reset in `@layer base`, which Tailwind 3 takes for its own directive and refuses in a file without `@tailwind base`; it is `@layer base.ispa` now. The rules in one container query stand together, which makes `table.css` smaller than it would be with the new layouts of the table.
- 1d06d20: Findings from the reference applications:
  
  - **Alert**: `headingLevel` sets the level of the title in the outline of the page, 1 to 6. It stays 3 without it.
  - **Select** (Vue, React, Blade): the list has the name of the field's label. It had the placeholder, such as "No coach" for the field "Coach". A test that finds the field by its label alone may now find the list as well: look for the role `combobox` with that name.
  - **Modal** (React): `destroyOnClose` takes the content away after the dialog has closed, as in Vue.
  - **React and Vue**: `routeLinks(navigate, { base })` makes a click handler for the element around the page. It gives plain clicks on the links that components draw from an `href` to the router of the application, so the page does not load again.
  - **Form item**: the message under a field starts 2px lower in the web packages, and 6px lower in Blade, so the focus ring of the field does not touch it. The height of the item stays the same for a message of one line.
- 8762b6e: **Table**: a table can fit its box. `stack` shows every record as a block of labels and values below a width of the table's own box, and `fold` on a column moves its cell under the row. Every cell is on the page once, so a resize keeps the focus, the selection and the fields of a form. `label` names a value there, and `caption` names the table. Without the new settings nothing changes. In Vue, React and Blade.

## 2026.12.27

### Patch Changes

- 269d8c9: A link button and the suggestion of an input keep their readable colour under the pointer and change their underline. In the dark theme the hover colour had a contrast of 3.06:1.

## 2026.12.26

### Patch Changes

- 82c2c93: The npm page of each package links to the documentation and to the issue tracker.

## 2026.12.25

### Patch Changes

- 63d9a90: **React, HTML, Astro, Svelte, Alpine and Blade: text that a date or time picker cannot take stays in the field with the reason, and the form does not send the old value in its place.** Before, the field went back to the last accepted value without a word, so `31/02/2027` followed by Save sent the date from before. Vue has done this since 2026.12.24.
  
  - Text that does not fit `format`, a day that does not exist, a blocked day, one end of a pair without the other, and with the swap off an end before the start are refused. The input is marked invalid, the reason is under it and is its custom validity, and the submit is stopped, also with `novalidate`. In HTML, Astro, Svelte, Alpine and Blade the old value is not in the form data either.
  - A choice in the open panel that **OK** has not confirmed is sent by a press on Save, by Enter and by a submit from a script. Half a pair stops the submit. Escape drops it. **Migration:** a press on the empty page used to drop the choice and now takes it, as leaving the field does; a Cancel button of the page has to write the old value back.
  - For a page that sends without a form, the reason comes with `onTextError` (React), `ontexterror` (Svelte), the event `ispa:text-error` of the tag (HTML, Astro) or `text-error` (Alpine, Blade), and an empty string when it ends. Save only while it is empty.
  - Escape in the closed field brings the accepted value back. A new day for the end of a range with a time keeps the time of that end in HTML, Astro and Svelte. A reset of the form brings the first value of a Blade picker back.
  
  Not stopped: a button with `formnovalidate`, and `form.submit()` in a script.
  
  Blade: text from `old()` that is no date stays in the field and stops the next submit, where it was posted as an empty value. Views of the four pickers that a site has published keep working but show no message: publish them again. The new texts are `datepicker.blocked`, `datepicker.invalid`, `datepicker.choose`, `rangepicker.incomplete`, `timepicker.invalid` and `timepicker.incomplete`, in English and Vietnamese. Plain HTML pages have the same keys with the prefix `ispa.`.

## 2026.12.24

### Minor Changes

- 8a177dc: A `circle` button with an icon and no label is a real circle at every size, also while it loads. It was an oval before: 40 by 32 pixels at the default size. In Blade, one of size `md` or `lg` also gets the full height of its size. A circle button with a label, or with `block`, looks as before.
  
  Plain HTML: add the new class `ispa-button--icon-only` beside `ispa-button--round`, because CSS cannot see that text is missing. A fixed width that a page set to correct the oval can go. `element-core` exports its classes as `BUTTON_ICON_ONLY`.

### Patch Changes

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

- 54f41c3: Under Windows forced colours (high contrast), buttons, text fields, textareas, selects and dialogs keep their edges. A disabled
  button or field is drawn in `GrayText`, an invalid field has a thicker edge, a link button has the colour of a link, the spinner of
  a busy button keeps its gap, and the list of a select shows its edge, the row of the keyboard and a disabled row. Nothing changes
  outside forced colours.
  
  New in the core package: `BUTTON_FORCED` and `BUTTON_FORCED_LINK`, the classes of these edges.
- 7102414: Windows forced colours (high contrast): checkbox, radio, switch, slider, line progress, tabs and segmented keep their states visible. Chosen, on and filled parts use the system highlight colour, disabled parts use the system grey, and controls that were drawn with shadows get a border. Nothing changes in normal colours.
- d9733e0: The tag `ispa-popconfirm` takes a question with markup from `<template data-part="title">` and `<template data-part="description">`. The style sheet of the switch shows the text of its state when `text-on` and `text-off` are both written.
- b7e20a9: React: `ITree` takes `empty` and says "No data" when it has no nodes. `ITimeRangePicker` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair and says why. Without either prop the two still swap without a word.
  
  A tree whose nodes arrive later shows "No data" until they do. Pass `empty` for what should show meanwhile (`empty=""` for nothing), and move a message of the page's own for an empty tree into it, or the page shows two.
- 82f4fc7: A disabled React `ISelect` looks disabled: the sunken fill, the faint text, the calm edge and the `not-allowed` cursor, as in Vue and Blade, and its box carries `aria-disabled` as in Vue. It kept the look of an enabled field.
- aa697e1: A loading switch keeps the keyboard focus and is announced as busy; it no longer carries the `disabled` attribute. It has `aria-disabled="true"` and `aria-busy="true"`, as a loading button has, looks the same, and no press toggles it. A page that styles or looks up `[disabled]` on a loading switch must use `[aria-busy="true"]`. What a form sends is unchanged: a named switch sends its current value while it is loading, and nothing when it is disabled. The Blade switch changes the same way.

## 2026.12.19

First stable release under the shared CalVer number; no change since 2026.12.18.

## 2026.12.18

### Patch Changes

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

First stable release under the shared CalVer number; no change since 2026.12.15.

## 2026.12.15

First stable release under the shared CalVer number; no change since 2026.12.14.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

First stable release under the shared CalVer number; no change since 2026.12.12.

## 2026.12.12

### Minor Changes

- 0087440: New package: the styles as plain compiled CSS with BEM class names, for pages without Tailwind. It has the token variables and the files of the action bar, alert, badge, card, countdown, date picker, descriptions, drawer, popover, skeleton, steps, timeline and tree, and of the avatar, avatar group, chip group, collapse, copy button, count, divider, empty, number field, progress, QR code, range picker, rating, rating summary, read more, result, segmented control, slider, spin, statistic, switch, tag, time picker, tooltip, usage meter, attention strip, badge count, breadcrumb, editable text, lightbox, popconfirm, stat strip, stat tile, time range picker, toggle button, button, text field, text area, select, checkbox, radio, form item, modal, tabs, table and pagination. `all.css` has everything in one file.
- 11f3657: New package `@ispa-tech/element-html`: Element for a page without a framework and without a build step, as one stylesheet and one script. It has every component of the React package.
  
  - Modal, drawer, popover and collapse are native elements that the script completes.
  - Select, date and time pickers, slider, segmented control, form, tabs, table, tree, lightbox, popconfirm, editable text and read more are tags around native elements. The native control holds the value and sends the usual `input` and `change` events, and it works without the script.
  - Tooltip, copy button, QR code, count and countdown are tags that draw themselves. The other components need the classes only.
  
  `@ispa-tech/element-css` has the files of the button, text field, text area, select, checkbox, radio, form item, tabs, table, pagination and modal.
