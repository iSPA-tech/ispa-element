# ispa-tech/element-blade

iSPA Element for Laravel Blade: the element components as anonymous Blade components (`<x-ispa::button>`), with the same props, markup and classes as the Vue components (`<i-button>`). Behavior comes from Alpine.js through `@ispa-tech/element-alpine`.

Requires PHP 8.3 with `ext-intl`, Laravel 12 or 13, Tailwind CSS 4 with `@ispa-tech/element-tokens`, and Alpine.js 3.

## Install

```bash
composer require ispa-tech/element-blade
npm install alpinejs @ispa-tech/element-alpine @ispa-tech/element-tokens
```

The service provider is discovered automatically. In the CSS entry, add the tokens and let Tailwind read the views (the path is relative to that CSS file):

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@source "../vendor/ispa-tech/element-blade/resources/views";
```

Put `<x-ispa::strings />` once in the layout (anywhere in the page): it writes the texts that JavaScript-built UI needs (the OK and Cancel of `$ispaConfirm`, the dismiss button of `$ispaNotify`) in the application language. Without it those texts are English.

In the JavaScript entry:

```js
import Alpine from 'alpinejs'
import IspaAlpine from '@ispa-tech/element-alpine'

Alpine.plugin(IspaAlpine)
Alpine.start()
```

## Components

`box`, `button`, `badge`, `alert`, `empty`, `skeleton`, `count`, `stat-tile`, `segmented`, `switch`, `toast`, `pricing-toggle`.

```blade
<x-ispa::alert variant="success" title="Saved" dismissible>Your changes are saved.</x-ispa::alert>

<x-ispa::segmented model-value="week" :options="$periods" aria-label="Period" x-model="period" />

<x-ispa::button variant="primary" href="{{ route('posts.create') }}">Write a post</x-ispa::button>
```

- Props are the contract props of each component (`packages/contracts/components`), written in kebab case: `native-type`, `model-value`.
- Extra attributes (`class`, `wire:*`, `x-*`, `data-*`) merge onto the root element.
- Every component renders its final state on the server. A page is readable and usable before Alpine starts.
- `segmented`, `switch` and a dismissible `alert` bind their value with `x-model` on the tag and dispatch `change` (or `close`).
- Put one `<x-ispa::toast />` in the layout; raise a message with `$ispaToast.success('Saved')`.
- With `x-model` on a component (they declare `x-modelable`), do not give the page variable the same name as the component's own property on the same element (`open` on dropdown, popover, popconfirm and tooltip; `value` on the form controls): the expression would bind the component to itself. Use `isOpen`, `selected`, and so on.
- There is no router: `to` (a string) and `href` on `button` and `stat-tile` make a plain link.
- Not in Blade yet: the small chart of the stat tile (`spark`, `spark-slot`), `icon`, `chart`, `attention-strip`, `stat-strip`.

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
