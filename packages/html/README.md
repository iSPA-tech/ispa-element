# @ispa-tech/element-html

iSPA Element for plain HTML: one stylesheet and one script. The page needs no framework, no build step and no Tailwind.

```html
<link rel="stylesheet" href="element.css">
<script src="element.iife.js" defer></script>
```

Both files are in the `dist` folder of the npm package. Copy them to your site.

With a bundler:

```bash
npm install @ispa-tech/element-html
```

```js
import '@ispa-tech/element-html'
import '@ispa-tech/element-html/element.css'
```

| File | Size (gzip) | What it holds |
|---|---|---|
| `element.css` | 28 kB | The token variables (light and dark) and every component of `@ispa-tech/element-css` |
| `element.js`, `element.iife.js` | 48 kB | The behaviour, as a module and as a plain script |

`pnpm build` also writes `dist/demo.html`. It opens from the disk and shows every sample with its markup.

## How it works

The markup is yours, so the content is on the page before the script runs. There are four kinds of component.

| Kind | Components | Script |
|---|---|---|
| Classes only | Button, badge, tag, card, steps, timeline, progress, statistic, pagination, descriptions and the other static ones; checkbox, radio, radio cards, chips, switch, stars, select | None |
| A native element with a little help | Modal and drawer (`<dialog>`), popover (`popover`), collapse (`<details>`), text field, text area, number field, toggle button | They work without it. It adds the dark area, the scroll lock, the place beside the button, and the buttons in a field. |
| A tag around native elements | Select with a search, date and time pickers, slider, segmented control, form, tabs, table, tree, lightbox, popconfirm, editable text, read more | Without it the native elements work: the browser's own select and calendar, a plain list, links to the pictures. |
| A tag that draws itself | Copy button, tooltip, QR code, count, countdown | Needed. What the page wrote in a QR code, a count or a countdown shows until then. |

Content that arrives later (htmx, a page transition, a section of a shop theme) works without a call.

The value of a field is always that of its native control. A form sends it, and a page listens to the usual `input` and `change` events. A script that sets the value, or changes the markup inside a tag, calls `refresh()` on the tag:

```js
document.querySelector('#city').value = 'hue'
document.querySelector('#city').closest('ispa-select').refresh()
```

A component takes one class for each choice, and so does each part that the choice changes. The samples in `demo/` have them all:

```html
<button type="button" class="ispa-button ispa-button--primary ispa-button--base">Save</button>
```

A round button with an icon alone takes one class more, because CSS cannot see that text is missing. Without it the button is an oval. It needs an `aria-label`:

```html
<button type="button" class="ispa-button ispa-button--default ispa-button--base ispa-button--round ispa-button--icon-only" aria-label="Settings"><svg class="ispa-button__icon" …></svg></button>
```

## State comes from the attribute

| Attribute | On | Look |
|---|---|---|
| `disabled`, or `aria-disabled="true"` on a link | Button | Faded, no press |
| `aria-busy="true" aria-disabled="true"` | Button | Faded. It keeps the focus and ignores presses. Put `<span class="ispa-button__spinner" aria-hidden="true"></span>` in it. |
| `disabled`, `aria-invalid="true"` | The control of a field: `<input>`, `<textarea>`, `<select>` | Disabled, or a red edge |
| `checked`, `disabled` | The box of a checkbox, a radio, a switch, a chip, a star | On, or faded |
| `aria-pressed="true"` | Toggle button | On |
| `aria-selected`, `aria-disabled` | Tab | Chosen, or cannot be chosen |
| `aria-current="page"`, `aria-disabled="true"` | A link of the pagination | The page shown, or no link |
| `aria-sort` | The header of a column | The arrow of the order |
| `hidden` | Any component | Not shown |

## Dialogs

```html
<button type="button" class="ispa-button ispa-button--default ispa-button--base" commandfor="rename" command="show-modal">Rename</button>

<ispa-dialog>
  <dialog id="rename" class="ispa-modal ispa-modal--top" aria-labelledby="rename-title">…</dialog>
</ispa-dialog>
```

- `command="show-modal"` opens the dialog, `command="close"` closes it with the `value` of the button, `command="request-close"` cancels it. For a browser without these commands, the script does the same.
- Escape, `request-close` and a press on the dark area send `cancel` to the dialog. `preventDefault()` there keeps it open.
- `closedby="closerequest"` leaves out the dark area, `closedby="none"` leaves out Escape too.
- The first control of the content gets the focus, so the close button is last in the markup of a modal.

## Tags

Every sample in `demo/` has the full markup.

### Around native elements

| Tag | Around | Attributes |
|---|---|---|
| `<ispa-dialog>` | A `<dialog>` | None. See `closedby` above. |
| `<ispa-popover>` | A button and its `[popover]` panel | `placement` (`bottom-start`, `top` and so on), `trigger` (`hover`, `focus` or both; left out, the button opens it with `popovertarget`) |
| `<ispa-select>` | The field of a `<select>`, also with `multiple` and `<optgroup>` | `searchable`, `clearable`, `placeholder`, `empty-text`, `clear-label`, `remove-label` |
| `<ispa-picker>` | An `<input>` of the type `date`, `week`, `month`, `time` or `datetime-local`, or two of them for a range | `picker` (`quarter` or `year`, with a text input), `format` (`DD/MM/YYYY`; the form still sends `YYYY-MM-DD`), `clearable`, `locale`, `week-start`. The limits are `min`, `max` and `step` of the input (a date outside `min` and `max` is refused with a message, chosen or typed), and the presets a `<datalist>`. Two times also take `auto-swap` (swap an end before the start and say so), `auto-swap="false"` (refuse one that a person entered; the form sends neither end until the two are in order) and `allow-overnight` (keep it and say "Next day"); without them the two swap without a word. Property `disabledDate`: a function that gets a day and says whether it is blocked. |
| `<ispa-slider>` | An `<input type="range">` | None |
| `<ispa-segmented>` | Labels with radios | None |
| `<ispa-form>` | A `<form>` | None. On a control: `data-value-missing="Enter your name"`, a name of `ValidityState`, or `data-message` for all of them. |
| `<ispa-tabs>` | A `[role="tablist"]` and its panels | Method `select(index)` |
| `<ispa-table>` | A table | On a header: `data-sort="number"`. On a cell whose text is not its value: `data-value`. |
| `<ispa-tree>` | A nested `<ul>`, with a checkbox in each item for a tree with boxes | `block`, `lines`. On an item: `data-key`, `data-open`, `data-selected`, `data-disabled`, `data-lazy`. A checked key that is not loaded yet: `<input type="hidden" data-part="unloaded">` with its `name` and `value`, in the item it stands under. |
| `<ispa-lightbox>` | Links to pictures, with the class `ispa-lightbox__thumbnail` | On a link: `data-caption` |
| `<ispa-popconfirm>` | A button or a link | `question`, `description`, `ok-text`, `cancel-text`, `danger`, `placement`, `disabled` |
| `<ispa-editable-text>` | A text `<input>` | `as` (`h1` to `h6`, `p`, `strong`) |
| `<ispa-read-more>` | A text and its button | `less-label` |
| `<ispa-timeline>` | A timeline whose line fills as the page is read | None. Needs `data-motion="expressive"`. |

### That draw themselves

| Tag | Attributes |
|---|---|
| `<ispa-tooltip>` around one element | `text`, `placement` (`top`), `delay` in milliseconds (100). Methods `show()` and `hide()`. For a hint with markup, leave out `text` and add `<div class="ispa-tooltip" role="tooltip" popover="manual">`. |
| `<ispa-copy-button>` | `value`, or `target` with the selector of an element; `label`, `copied-label`, `failed-label`; `variant`, `size`, `icon-only`, `disabled`, `timeout` in milliseconds (2000) |
| `<ispa-qr-code>` | `value`, `size` in pixels (160), `ecc` (`L`, `M`, `Q`, `H`), `icon`, `label`, `color="primary"`, `download` |
| `<ispa-count>` | `value`, `mode="odometer"`, `duration` (`fast`, `base`, `slow` and so on), `locale`, `format`: the options of `Intl.NumberFormat` as JSON |
| `<ispa-countdown>` | `to`, `units="days hours"`, `look="flip"`, `label`, `locale`, `show-date="false"` |

These draw again when the page changes an attribute.

## Events

All of them bubble. "Can wait" means that the page can call `preventDefault()`, or answer later with `event.detail.wait(promise)`: the button is busy until then.

| Event | From | `detail` |
|---|---|---|
| `ispa:dismiss` | An alert, a tag or a badge whose close button was pressed | `preventDefault()` keeps it on the page |
| `ispa:copy`, `ispa:copy-failed` | `<ispa-copy-button>` | The text that was copied |
| `ispa:change` | `<ispa-tabs>` | `index`, `tab` and `panel` |
| `ispa:sort` | `<ispa-table>` | `column` and `order`. `preventDefault()` for a page that sorts on the server. |
| `ispa:select` | `<ispa-table>`; `<ispa-tree>` | The chosen `rows`; `key` and `item` |
| `ispa:toggle` | A toggle button | The new state. `preventDefault()` keeps the old one. |
| `ispa:toggle`, `ispa:load` | `<ispa-tree>` | `key` and `item`. On `ispa:load` the page adds the `<ul>` to `item` and calls `refresh()`. |
| `ispa:confirm`, `ispa:cancel` | `<ispa-popconfirm>` | Can wait. When the promise fails, the press goes no further. |
| `ispa:save`, `ispa:cancel` | `<ispa-editable-text>` | `value`. Can wait. A text that the promise gives is the reason why it was not saved. |
| `ispa:finish` | `<ispa-countdown>` | |
| `ispa:text-error` | A date or time picker | Why the typed text or the choice was not taken, and an empty string when that ends. A form is stopped without it; a page that sends by script saves only while it is empty. |
| `ispa:open`, `ispa:close` | `<ispa-lightbox>` | |

```html
<ispa-popconfirm question="Delete this post?" danger>
  <button type="submit" class="ispa-button ispa-button--danger ispa-button--base">Delete</button>
</ispa-popconfirm>
```

The question needs the script. A page that cannot do without it asks on the server as well.

## Texts

The tags speak English. `data-ispa-texts` gives other words, on `<html>` for the whole page or on one tag. The keys are those of the Vue and React packages.

```html
<html lang="vi" data-ispa-texts='{"ispa.datepicker.today": "Hôm nay", "ispa.popconfirm.cancel": "Hủy"}'>
```

Dates, numbers and the names of the months follow `lang`.

## Text field

The clear button is hidden while the placeholder shows. A field that has one therefore needs a placeholder; a single space is enough. The count follows `maxlength`.

## Descriptions

The page writes the columns as cells of a table. Under 576 pixels they stand under each other.

## Theme

`data-theme="dark"` on `<html>` turns the colours dark, and `data-motion="expressive"` turns the livelier motion on. Your own `:root { --color-primary: … }` wins in any load order.

## Browsers

Chrome 114, Firefox 128 and Safari 17, or later. In a collapse whose panels share a `name`, one panel at a time stays open from Chrome 120, Firefox 130 and Safari 17.2; before that, several can be open.
