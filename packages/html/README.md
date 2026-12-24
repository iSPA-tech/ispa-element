# @ispa-tech/element-html

iSPA Element for plain HTML: one stylesheet and one script. The page needs no framework, no build step and no Tailwind.

```html
<link rel="stylesheet" href="element.css">
<script src="element.iife.js" defer></script>
```

With a bundler:

```js
import '@ispa-tech/element-html'
import '@ispa-tech/element-html/element.css'
```

| File | Size (gzip) | What it holds |
|---|---|---|
| `element.css` | 23 kB | The token variables (light and dark) and every component of `@ispa-tech/element-css` |
| `element.js`, `element.iife.js` | 12 kB | The behaviour, as a module and as a plain script |

`pnpm build` also writes `dist/demo.html`. It opens from the disk and shows every sample with its markup.

## How it works

The markup is yours, so the content is on the page before the script runs. There are three kinds of component.

| Kind | Components | Script |
|---|---|---|
| Classes only | Button, badge, tag, card, steps, timeline, progress, and the other static ones | None |
| A native element with a little help | Modal and drawer (`<dialog>`), popover (`popover`), collapse (`<details>`), text field | They open without it. It adds the dark area, the scroll lock, the place beside the button, and the buttons in a field. |
| An element that draws itself | `<ispa-copy-button>`, and the hint of `<ispa-tooltip>` | Needed |

Content that arrives later (htmx, a page transition, a section of a shop theme) works without a call.

A component takes one class for each choice, and so does each part that the choice changes. The samples in `demo/` have them all:

```html
<button type="button" class="ispa-button ispa-button--primary ispa-button--base">Save</button>
```

## State comes from the attribute

| Attribute | On | Look |
|---|---|---|
| `disabled`, or `aria-disabled="true"` on a link | Button | Faded, no press |
| `aria-busy="true" aria-disabled="true"` | Button | Faded. It keeps the focus and ignores presses. Put `<span class="ispa-button__spinner" aria-hidden="true"></span>` in it. |
| `disabled`, `aria-invalid="true"` | The `<input>` of a field | Disabled, or a red edge |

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

| Tag | Attributes |
|---|---|
| `<ispa-dialog>` around a `<dialog>` | None. See `closedby` above. |
| `<ispa-popover>` around a button and its `[popover]` panel | `placement` (`bottom-start`, `top` and so on), `trigger` (`hover`, `focus` or both; left out, the button opens it with `popovertarget`) |
| `<ispa-tooltip>` around one element | `text`, `placement` (`top`), `delay` in milliseconds (100). Methods `show()` and `hide()`. For a hint with markup, leave out `text` and add `<div class="ispa-tooltip" role="tooltip" popover="manual">`. |
| `<ispa-copy-button>` | `value`, or `target` with the selector of an element; `label`, `copied-label`, `failed-label`; `variant`, `size`, `icon-only`, `disabled`, `timeout` in milliseconds (2000) |

| Event | From | |
|---|---|---|
| `ispa:dismiss` | An alert, a tag or a badge whose close button was pressed | `preventDefault()` keeps it on the page |
| `ispa:copy`, `ispa:copy-failed` | `<ispa-copy-button>` | `detail` is the text that was copied |

## Text field

The clear button is hidden while the placeholder shows. A field that has one therefore needs a placeholder; a single space is enough. The count follows `maxlength`.

## Theme

`data-theme="dark"` on `<html>` turns the colours dark, and `data-motion="expressive"` turns the livelier motion on. Your own `:root { --color-primary: … }` wins in any load order.

## Browsers

Chrome 114, Firefox 128 and Safari 17, or later. In a collapse whose panels share a `name`, one panel at a time stays open from Chrome 120, Firefox 130 and Safari 17.2; before that, several can be open.
