# ispa-tech/element-blade

iSPA Element for Laravel Blade: the element components as anonymous Blade components (`<x-ispa::button>`), with the same props, markup and classes as the Vue components (`<i-button>`). Behavior comes from Alpine.js through `@ispa-tech/element-alpine`.

Requires PHP 8.3 with `ext-intl`, Laravel 12 or 13, Tailwind CSS 4 with `@ispa-tech/element-tokens`, and Alpine.js 3.

## Install

```bash
composer require ispa-tech/element-blade:<version>
npm install --save-exact alpinejs @ispa-tech/element-alpine@<version> @ispa-tech/element-tokens@<version>
```

Replace `<version>` with one number for the three packages, the newest [release](https://github.com/iSPA-tech/ispa-element/releases), and commit `composer.lock` and the npm lockfile. Versions are calendar dates, not semantic versions: a `^` range takes every later release of the year, and the views of one release are written for the script of that release.

The service provider is discovered automatically. In the CSS entry, add the tokens, and let Tailwind read the views and the class list of the Alpine plugin (the paths are relative to that CSS file):

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@source "../../vendor/ispa-tech/element-blade/resources/views";
@source "../../node_modules/@ispa-tech/element-alpine/dist/classes.txt";
```

The second `@source` line covers the interface that the Alpine plugin builds from JavaScript. Keep it even though the Blade views contain most of the same classes: without it the dialog of `$ispaConfirm` and `x-ispa-confirm` opens in the top left corner of the page, only as wide as its text, over a much fainter backdrop.

A path is worked out from the folder of the CSS file that holds the `@source` line. From `resources/css/app.css`, the project root is two levels up, hence `../../`. If your CSS file is `resources/app.css`, the root is one level up, so write `../vendor/...` and `../node_modules/...` instead. A path that points nowhere does not fail the build. The components just come out unstyled.

Put `<x-ispa::strings />` once in the layout (anywhere in the page): it writes the texts that JavaScript-built UI needs (the OK and Cancel of `$ispaConfirm`, the dismiss button of `$ispaNotify`) in the application language. Without it those texts are English.

In the JavaScript entry:

```js
import Alpine from 'alpinejs'
import IspaAlpine from '@ispa-tech/element-alpine'

Alpine.plugin(IspaAlpine)
Alpine.start()
```

Does the site send a Content Security Policy without `'unsafe-eval'`? Import Alpine from `@alpinejs/csp` instead: [A strict Content Security Policy](https://github.com/iSPA-tech/ispa-element/blob/main/packages/blade/docs/csp.md) has the policy that the components need and what your own expressions can hold.

Update the Composer package and `@ispa-tech/element-alpine` together, to releases of the same day: the markup of one release is written for the script of that release.

## Set up the layout

```blade
<head>
    <x-ispa::theme-head />
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-bg text-ink">
    <x-ispa::theme-switch />
    {{ $slot }}
    <x-ispa::strings />
    <x-ispa::toast />
    @if (session('status'))
        <div x-data x-init="$ispaToast.success(@js(session('status')))"></div>
    @endif
</body>
```

`theme-head` applies the stored theme before the first paint. The last block shows a flash message of a redirect, such as `->with('status', 'Saved.')`, as a toast.

## Ask before an action

Put `x-ispa-confirm` on a submit button or a link. The click asks first: Cancel stops it, and OK lets it through. Add `.danger` for a red OK button. The element must be inside an Alpine component, so add `x-data` when it is not: without one the click goes through and nothing is asked.

```blade
<x-ispa::button native-type="submit" x-data x-ispa-confirm.danger="'Delete this post?'">Delete</x-ispa::button>
```

For a title and a text of its own on OK, give an object with the options of `$ispaConfirm`:

```blade
<x-ispa::button native-type="submit" x-data x-ispa-confirm.danger="{ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete' }">Delete</x-ispa::button>
```

With values of PHP, let Laravel write the object, so that a quote in a title stays text: `x-ispa-confirm.danger="{{ Js::from(['title' => 'Delete '.$post->title.'?', 'okText' => 'Delete']) }}"`.

In script, `$ispaConfirm` returns a promise that resolves `true` on OK and `false` on Cancel or Escape:

```html
<button type="button" x-data x-on:click="await $ispaConfirm({ title: 'Publish now?', content: 'Readers see it at once.', okText: 'Publish' }) && publish()">Publish</button>
```

The options are `title`, `content`, `okText`, `cancelText`, `danger` and `confirmText`. They are not the options of the Vue `confirm()`: there is no `okType`, `onOk` or `onCancel`. The focus starts on OK, and with `danger` on Cancel, so that Enter does not delete. For a small question beside one button use `popconfirm`.

## A page of records from Eloquent

`data-source` of a table takes a paginator as it is: `:data-source="Post::paginate(10)"`. `paginate()` also gives the total, the page size and the page parameter, so `pagination` can be left out. `simplePaginate()` and `cursorPaginate()` have no total: the table draws the rows and no page numbers, so put `{{ $posts->links() }}` under it. This starts with 2026.12.26. In an earlier release a paginator draws ten empty rows: pass `$posts->items()` with `:pagination="['total' => $posts->total(), 'pageSize' => $posts->perPage()]"`.

## Components

Every element component except `chart` (run `php bin/check-parity.php` to list each contract with its Blade tag and example):

- Navigation and content: `breadcrumb`, `image`, `text-effect`, `copy-button`, `code-block`, `announcement-pill`, `theme-switch` (put `<x-ispa::theme-head />` in `<head>` to apply the stored theme before the first paint), `logo-marquee`, `carousel` with `carousel-item`, `testimonial`, `lightbox`, `toc`, `banner`, `action-bar`, `rating-summary`, `command-palette`, `plan-compare`, `otp-input`, `color-input`, `back-to-top`, `reading-progress`, `sticky-header`, `password-strength`, `compare-slider`, `usage-meter`, `backdrop`, `countdown`, `save-status`, `qr-code`, `network-status`, `read-more`, `editable-text`, `share-button`, `float-button`, `ticker`, `embed`, `language-switch`, `app-download` (store slots are `ios-badge` and `android-badge`), `toggle-button`, `avatar-group`, `add-to-calendar`, `calendar` (month view; previous, next and today are links, set `monthParam` to rename `?month=`).
- Layout and display: `box`, `card`, `divider`, `descriptions` (`descriptions-item`), `list` (`list-item`, `list-item-meta`), `timeline` (`timeline-item`), `steps`, `statistic`, `progress`, `result`, `spin`, `skeleton`, `empty`, `count`, `stat-tile`, `stat-strip`, `attention-strip`, `pricing-toggle`.
- Labels and feedback: `button`, `badge`, `badge-count`, `tag`, `avatar`, `icon`, `alert`, `toast`; imperative `$ispaConfirm`, `x-ispa-confirm` and `$ispaNotify` (no tag).
- Form: `form`, `form-item`, `input`, `textarea`, `input-number`, `checkbox`, `checkbox-group`, `radio`, `radio-group`, `radio-button`, `chip-group`, `select` (`select-option`, `select-opt-group`), `auto-complete`, `cascader`, `slider`, `rate`, `segmented`, `switch`, `date-picker`, `range-picker`, `time-picker`, `time-range-picker`, `upload`, `sortable-list` (with `sortable-list.item`).
- Navigation and disclosure: `tabs` (`tab-panel`), `collapse` (`collapse-panel`), `pagination`, `menu` (`menu-item`, `menu-divider`), `dropdown`.
- Overlays: `modal`, `drawer`, `popover`, `popconfirm`, `tooltip`.
- Data: `table`, `tree`.

```blade
<x-ispa::alert variant="success" title="Saved" dismissible>Your changes are saved.</x-ispa::alert>

<x-ispa::segmented model-value="week" :options="$periods" aria-label="Period" x-model="period" />

<x-ispa::button variant="primary" href="{{ route('posts.create') }}">Write a post</x-ispa::button>
```

- Props are the contract props of each component (`packages/contracts/components`), written in kebab case: `native-type`, `model-value`.
- Extra attributes (`class`, `wire:*`, `x-*`, `data-*`) merge onto the root element.
- A page may listen to an event that the component uses itself, also under the same name: both listeners run, each once. `ispa-dialog-open` reaches every dialog of the page, so ask for the id: `<x-ispa::modal id="rename" x-on:ispa-dialog-open.window="$event.detail.id === 'rename' && load()">`. An `x-data` on the tag of a component that has one replaces the component's own, and the component stops working: put it on an element around the component.
- Every component renders its final state on the server. A page is readable and usable before Alpine starts.
- `segmented`, `switch` and a dismissible `alert` bind their value with `x-model` on the tag and dispatch `change` (or `close`).
- OK of a `modal` closes it at once. To save first, hand over the promise: `x-on:ispa-ok="$event.detail.wait(save())"`. OK is busy and the person cannot close the dialog until the promise settles; it closes when the promise fulfils and stays open when it rejects. With `ok-form` the form is sent when the promise fulfils.
- `<x-ispa::form send-once>` stops a second submit while the first is on its way, and `form-key` keeps the errors and the old input of forms with the same field names apart. `@ispaCell('key') ... @endIspaCell` inside a `table` draws the cells of a column with any component. See [docs/forms.md](docs/forms.md), with a controller and a view that run. It also has samples for an error under another name, a switch that saves at once, a message after a redirect and Cancel while a form is on its way.
- Put one `<x-ispa::toast />` in the layout; raise a message with `$ispaToast.success('Saved')`.
- With `x-model` on a component (they declare `x-modelable`), do not give the page variable the same name as the component's own property on the same element (`open` on dropdown, popover, popconfirm and tooltip; `value` on the form controls): the expression would bind the component to itself. Use `isOpen`, `selected`, and so on.
- There is no router: `to` (a string) and `href` on `button` and `stat-tile` make a plain link.
- A cascader posts its path in two shapes (a string such as `2/22` without JavaScript, `name[]` parts with Alpine): read either with `\IspaTech\Element\Blade\Support::cascaderPath($request->input('area'))`, which returns the array of values (pass `true` as the second argument for `multiple`).
- Not in Blade: `chart`, and the small chart of the stat tile (`spark`, `spark-slot`), which needs it. Props that take a function in Vue (`rowClassName`, `filterOption`, `disabledDate`, `loadData`, ...) have a Blade form: `@ispaCell` or `cells` closures on `table`, `load-url` on `tree`, `disabled-dates` on the pickers; each component's header comment says which.

## Embeds and the YouTube picture

`<x-ispa::embed>` creates the player only after the visitor presses it. A YouTube embed without a `poster` still loads the picture of the video from `i.ytimg.com` with the page. To ask nothing of Google before the press, see [docs/embed-privacy-migration.md](docs/embed-privacy-migration.md).

## Language, numbers and icons

Strings follow the application language (`en` and `vi` are included). Publish them to change the wording:

```bash
php artisan vendor:publish --tag=ispa-element-lang
```

`count` and `stat-tile` format numbers on the server for the application locale, with the same result as `Intl.NumberFormat` in the browser.

Icons are a map of name to SVG path (24 by 24). The package ships the icons its own components draw; add more in `config/ispa-element.php` (`php artisan vendor:publish --tag=ispa-element-config`).

## Development

```bash
composer install   # inside packages/blade
composer test
pnpm build && pnpm gate:blade   # from the repository root: renders the examples and runs the Playwright gate
```

## License

MIT
