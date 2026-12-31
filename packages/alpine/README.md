# @ispa-tech/element-alpine

iSPA Element for Alpine.js 3: entrance and count directives for site pages, and the behavior of the Blade components (`ispa-tech/element-blade`). The logic comes from `@ispa-tech/element-core`, the same code the Vue adapter uses.

## Use

With a bundler:

```js
import Alpine from 'alpinejs'
import IspaAlpine from '@ispa-tech/element-alpine'

Alpine.plugin(IspaAlpine)
Alpine.start()
```

With Alpine as a static script, load the IIFE file first; it registers itself when Alpine starts:

```html
<script defer src="/vendor/element-alpine.iife.js"></script>
<script defer src="/vendor/alpine.min.js"></script>
```

## What it registers

| Name | Kind | Purpose |
| --- | --- | --- |
| `x-ispa-reveal` | directive | Sets `data-reveal="pending"` on an element below the fold, then `data-revealed` when it scrolls into view. Style the waiting state with `not-print:data-[reveal=pending]:` utilities, so a printed page never has a hidden section. |
| `x-ispa-count` | directive | Formats a number for `<html lang>`, counts to a new value, and counts up from zero when it first scrolls into view. `.odometer` rolls digit columns. |
| `ispaSegmented`, `ispaSwitch`, `ispaAlert`, `ispaToast`, `ispaPricingToggle` | data | Behavior of the Blade components with the same names. |
| `ispaDialog` | data | Behavior of the Blade modal and drawer. A listener of `ispa-ok` can call `$event.detail.wait(promise)`: OK is busy and the person cannot close the dialog until the promise settles; the dialog closes when it fulfils and stays open when it rejects. |
| `x-ispa-confirm` | directive | On a submit button or a link: the click asks first. The expression is the message, or an object with the options of `$ispaConfirm`. `.danger` makes OK red. |
| `$ispaConfirm` | magic | `await $ispaConfirm({ title, content, okText, cancelText, danger, confirmText })` is `true` on OK and `false` on Cancel or Escape. |
| `$ispaToast` | magic | `$ispaToast.success('Saved')`. In scripts, import `toast`, or use `window.IspaElement.toast` with the IIFE file. |

Every page is readable and usable before Alpine starts: markup is rendered in its final state, an element already on screen is never hidden, and under reduced motion nothing moves.

## Tailwind

The plugin adds classes from JavaScript (odometer columns, the visually hidden final number, the confirm dialog, the notifications). Tailwind does not read them from the package's code, so add the class list as a source. Sites that use the Blade package need it too: its views do not contain every class of the confirm dialog.

```css
@source "../node_modules/@ispa-tech/element-alpine/dist/classes.txt";
```

The path is worked out from the folder of the CSS file that holds the line. The one above suits a CSS file one folder below the project root, such as `src/app.css`. In a Laravel application with `resources/css/app.css`, the root is two levels up, so write `../../node_modules/...`. A path that points nowhere does not fail the build. The classes are just missing.

## License

MIT
