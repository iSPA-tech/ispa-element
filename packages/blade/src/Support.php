<?php

namespace IspaTech\Element\Blade;

use Illuminate\View\ComponentAttributeBag;
use NumberFormatter;

/**
 * Helpers the component views share: icon paths, ids, and number formatting that matches what
 * `Intl.NumberFormat` gives in the browser, so the server text and the text Alpine writes are the same.
 */
final class Support
{
    /**
     * Status icon paths for a 20 by 20 view box, drawn with fill-rule and clip-rule "evenodd".
     * The same paths as `packages/core/src/icons.ts`; a test keeps the two equal.
     */
    public const STATUS_ICONS = [
        'default' => 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z',
        'info' => 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z',
        'success' => 'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z',
        'warning' => 'M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z',
        'danger' => 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z',
    ];

    public const CLOSE_ICON = 'M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z';

    /** ICU's compact short decimal style (`UNUM_DECIMAL_COMPACT_SHORT`); PHP 8.3 has no constant for it. */
    private const COMPACT_SHORT = 14;

    private static int $serial = 0;

    /** The part of every id that differs between responses. */
    private static ?string $response = null;

    /**
     * The lang strings that UI built in JavaScript uses (the confirm dialog, the notification host): the key the plugin asks
     * for, and the lang key it is translated from. `<x-ispa::strings />` writes them for the page language.
     */
    public const JS_STRINGS = [
        'confirm.ok' => 'ispa-element::element.confirm.ok',
        'confirm.cancel' => 'ispa-element::element.confirm.cancel',
        'confirm.type-to-confirm' => 'ispa-element::element.confirm.type_to_confirm',
        'notification.dismiss' => 'ispa-element::element.notification.dismiss',
        'tree.error' => 'ispa-element::element.tree.error',
        'cascader.empty' => 'ispa-element::element.cascader.empty',
        'cascader.clear' => 'ispa-element::element.cascader.clear',
        'cascader.remove' => 'ispa-element::element.cascader.remove',
        'upload.remove' => 'ispa-element::element.upload.remove',
        'upload.uploading' => 'ispa-element::element.upload.uploading',
        'upload.progress' => 'ispa-element::element.upload.progress',
        'upload.done' => 'ispa-element::element.upload.done',
        'upload.error' => 'ispa-element::element.upload.error',
        'upload.error_detail' => 'ispa-element::element.upload.error_detail',
        'upload.failed' => 'ispa-element::element.upload.failed',
        'upload.wait' => 'ispa-element::element.upload.wait',
    ];

    // The shared look of the form controls, from `packages/vue/src/control-size.ts` (literal class names so the Tailwind scanner finds them).
    public const CONTROL_HEIGHT = ['xs' => 'h-6', 'sm' => 'h-7', 'base' => 'h-8', 'md' => 'h-9', 'lg' => 'h-10'];

    /** With an email suggestion the root wraps, and every part of the row but the suggestion keeps the height of the size. */
    public const SUGGEST_ROW = [
        'xs' => 'flex-wrap [&>:not([data-part=suggestion])]:h-6',
        'sm' => 'flex-wrap [&>:not([data-part=suggestion])]:h-7',
        'base' => 'flex-wrap [&>:not([data-part=suggestion])]:h-8',
        'md' => 'flex-wrap [&>:not([data-part=suggestion])]:h-9',
        'lg' => 'flex-wrap [&>:not([data-part=suggestion])]:h-10',
    ];

    public const FIELD_TEXT = ['xs' => 'text-xs', 'sm' => 'text-xs', 'base' => 'text-sm', 'md' => 'text-sm', 'lg' => 'text-base'];

    public const FIELD_PADDING = ['xs' => 'px-2', 'sm' => 'px-2', 'base' => 'px-[11px]', 'md' => 'px-3', 'lg' => 'px-3'];

    public const FIELD_RADIUS = ['xs' => 'rounded-md', 'sm' => 'rounded-md', 'base' => 'rounded-lg', 'md' => 'rounded-lg', 'lg' => 'rounded-lg'];

    public const FIELD_BOX = 'bg-surface text-ink inset-ring forced-colors:border forced-colors:border-[CanvasText] transition-[box-shadow,background-color] duration-fast ease-standard motion-reduce:transition-none '
        .'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus '
        .'expressive:transition-[box-shadow,background-color,outline-width,outline-offset] expressive:duration-fast';

    public const FIELD_TONE = [
        'default' => 'inset-ring-border-strong hover:inset-ring-primary has-[:focus-visible]:inset-ring-primary',
        'error' => 'inset-ring-danger forced-colors:border-2',
        'warning' => 'inset-ring-warning',
    ];

    public const NATIVE_CONTROL_RESET = 'border-0 bg-none text-[length:inherit] focus:ring-0 focus:ring-offset-0';

    public const FIELD_DISABLED = 'bg-surface-sunken text-ink-faint cursor-not-allowed hover:inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]';

    /** The size to render: an unknown name falls back to `base`. */
    public static function controlSize(string $size): string
    {
        return isset(self::CONTROL_HEIGHT[$size]) ? $size : 'base';
    }

    /**
     * The path a `cascader` posted, as an array of its values (strings), whatever shape it came in: the string of the no-JS
     * select (`2/22`, each value `rawurlencode`d so a value with "/" cannot collide), or the parts Alpine posts as `name[]`.
     * With `$multiple` it returns the list of paths: from `name[]` of strings (no JS) or `name[i][]` (Alpine).
     *
     * @return list<string>|list<list<string>>
     */
    public static function cascaderPath(mixed $value, bool $multiple = false): array
    {
        $parts = fn (mixed $one): array => match (true) {
            $one === null || $one === '' || $one === [] => [],
            is_array($one) => array_values(array_map('strval', array_filter($one, fn ($part) => $part !== null && $part !== ''))),
            default => array_map('rawurldecode', explode('/', (string) $one)),
        };

        if (! $multiple) {
            return $parts($value);
        }
        if ($value === null || $value === '') {
            return [];
        }

        return array_values(array_filter(array_map($parts, array_values((array) $value)), fn (array $path) => $path !== []));
    }

    /** `tags[]` and `user[name]` as the dot path Laravel's `old()` and error bag use (`tags`, `user.name`). */
    public static function dotName(?string $name): ?string
    {
        if ($name === null || $name === '') {
            return null;
        }

        return trim(str_replace(['[]', '[', ']'], ['', '.', ''], $name), '.');
    }

    /** @var array<string, string> Labels of the form items rendered since the last form, by dot name. */
    private static array $fieldLabels = [];

    /** A form item tells the form around it its name and label; the form reads them for its error summary. */
    public static function noteField(string $name, string $label): void
    {
        $key = self::dotName($name);
        if ($key !== null) {
            self::$fieldLabels[$key] = $label;
        }
    }

    /**
     * The items noted since the last form, in order, then forgotten. Slots render before the view of the component
     * that holds them, so a form finds its own items here.
     *
     * @return array<string, string>
     */
    public static function takeFields(): array
    {
        $fields = self::$fieldLabels;
        self::$fieldLabels = [];

        return $fields;
    }

    /** The hidden field of a `<x-ispa::form form-key="...">`: Laravel flashes it with the old input, which then says which form was refused. */
    public const FORM_KEY = '_ispa_form';

    /**
     * What a form sets for its fields: its `form-key`, without one in a GET form, which posts none, and its `error-bag`.
     *
     * @param  array<string, mixed>  $props  the props of the form
     * @return array{key: string, bag: string}
     */
    public static function formScope(array $props): array
    {
        $text = fn (string $prop): string => is_scalar($value = $props[$prop] ?? null) || $value instanceof \Stringable ? trim((string) $value) : '';

        return ['key' => in_array(strtolower($text('method')), ['', 'get'], true) ? '' : $text('formKey'), 'bag' => $text('errorBag') ?: 'default'];
    }

    /**
     * The scope of the `<x-ispa::form>` around the component being rendered. A slot renders before the view of the form that holds it, so the
     * form cannot hand it down; Laravel keeps the props of every component whose slot is open. `@aware` does not do here: it takes a prop of
     * that name from any component.
     *
     * @return array{key: string, bag: string}
     */
    private static function openForm(): array
    {
        $env = app('view');
        [$stack, $data] = property_exists($env, 'componentStack') && property_exists($env, 'componentData')
            ? \Closure::bind(fn (): array => [$this->componentStack, $this->componentData], $env, $env::class)()
            : [[], []];
        // The name that `Blade::anonymousComponentPath(..., 'ispa')` gives the view: another package can have a `form` too.
        $form = hash('xxh128', 'ispa').'::form';
        for ($i = count($stack) - 1; $i >= 0; $i--) {
            if ($stack[$i] === $form) {
                return self::formScope($data[$i] ?? []);
            }
        }

        return self::formScope([]);
    }

    /** Whether the old input came from the form with this key; from one without a key when it is empty. */
    private static function cameFrom(string $key): bool
    {
        $posted = old(self::FORM_KEY);

        return (is_scalar($posted) ? (string) $posted : '') === $key;
    }

    /**
     * Whether the last request was sent by the form with this `form-key` and came back with its input. For what belongs to the form and
     * is outside it: `<x-ispa::modal :open="Support::refused('reject-12')">`. An empty key is no form.
     */
    public static function refused(string|int $key): bool
    {
        $key = trim((string) $key);

        return $key !== '' && self::cameFrom($key);
    }

    /**
     * `old()` for the form around the component being rendered. Laravel keeps one flat list of old input for the whole page, so the input
     * of one form would also fill a field of the same name in another. Every component reads old input here: nothing when another form sent it.
     */
    public static function old(?string $key = null, mixed $default = null): mixed
    {
        if (! self::cameFrom(self::openForm()['key'])) {
            return $key === null ? [] : $default;
        }

        return old($key, $default);
    }

    /**
     * The error bag of the request, from the shared `$errors` view variable or the session: the one that `error-bag` of the form names, and
     * an empty one when another form was refused. The view of the form itself gives its own scope: it is not open any more.
     *
     * @param  array{key: string, bag: string}|null  $scope
     */
    public static function errors(?array $scope = null): \Illuminate\Contracts\Support\MessageBag
    {
        $scope ??= self::openForm();
        if (! self::cameFrom($scope['key'])) {
            return new \Illuminate\Support\MessageBag;
        }
        $errors = app('view')->shared('errors') ?? (app()->bound('session') ? session('errors') : null);

        return $errors instanceof \Illuminate\Support\ViewErrorBag ? $errors->getBag($scope['bag']) : ($errors instanceof \Illuminate\Contracts\Support\MessageBag ? $errors : new \Illuminate\Support\MessageBag);
    }

    /**
     * The Alpine directives of a component for the element that also takes the attributes of the page. HTML keeps one attribute
     * per name, so a directive that the page writes under the same name would replace the component's: it then gets the other
     * spelling (`@` for `x-on:`), and when the page has that one too, a dot at the end, which is an empty modifier for Alpine.
     *
     * @param  array<string, string|null>  $own  Name to expression, with `x-on:` written out; null is left out.
     */
    public static function beside(ComponentAttributeBag $attributes, array $own): ComponentAttributeBag
    {
        $free = [];
        foreach (array_filter($own, fn (?string $value): bool => $value !== null) as $name => $value) {
            if ($attributes->has($name) && str_starts_with($name, 'x-on:')) {
                $name = '@'.substr($name, 5);
            }
            while ($attributes->has($name)) {
                $name .= '.';
            }
            $free[$name] = $value;
        }

        return new ComponentAttributeBag($free);
    }

    /** The id of the message a control with a failed `name` is described by: the same id on the control and on the form item, and another one in a form with another `form-key`. */
    public static function errorId(string $name): string
    {
        return 'ispa-error-'.trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower(self::openForm()['key'].'-'.self::dotName($name))), '-');
    }

    /**
     * What a control reads from the last request, by its `name`: the value (`old()` wins over `$value`), whether the
     * error bag has a message for the name, and the `aria-describedby` that points at the form item's message.
     *
     * @return array{value: mixed, invalid: bool, describedby: ?string}
     */
    public static function field(?string $name, mixed $value = null): array
    {
        $key = self::dotName($name);
        if ($key === null) {
            return ['value' => $value, 'invalid' => false, 'describedby' => null];
        }
        $invalid = self::errors()->has($key);

        return [
            'value' => app()->bound('session') ? self::old($key, $value) : $value,
            'invalid' => $invalid,
            'describedby' => $invalid ? self::errorId($key) : null,
        ];
    }

    /** A `descriptions-item` writes itself as one marker comment; `descriptions` reads the markers back out of its slot. */
    public static function pairMarker(?string $label, ?int $span, string $content): string
    {
        return '<!--ispa-pair:'.base64_encode((string) json_encode(['label' => $label, 'span' => $span, 'content' => $content], JSON_INVALID_UTF8_SUBSTITUTE)).'-->';
    }

    /**
     * The pairs of a rendered `descriptions` slot, in order.
     *
     * @return list<array{label: ?string, span: ?int, content: string}>
     */
    public static function readPairs(string $html): array
    {
        preg_match_all('/<!--ispa-pair:([A-Za-z0-9+\/=]+)-->/', $html, $matches);

        return array_map(fn (string $encoded) => json_decode(base64_decode($encoded), true), $matches[1]);
    }

    /**
     * Lay pairs out in rows of `$columns` columns by this rule: a pair that does not fit starts a new row,
     * the last pair of a row fills it. The PHP twin of `toRows` in `i-descriptions.vue`.
     *
     * @param  list<array{label: ?string, span: ?int, content: string}>  $pairs
     * @return list<list<array{pair: array, span: int}>>
     */
    public static function descriptionRows(array $pairs, int $columns): array
    {
        $rows = [];
        $row = [];
        $rest = $columns;
        $last = count($pairs) - 1;
        foreach (array_values($pairs) as $index => $pair) {
            $raw = ($pair['span'] ?? 0) ?: null;
            $merged = $raw ?: 1;
            $fill = fn (?int $span) => ['pair' => $pair, 'span' => $span === null || $span > $rest ? $rest : $span];
            if ($index === $last) {
                $row[] = $fill($raw);
                $rows[] = $row;
            } elseif ($merged < $rest) {
                $rest -= $merged;
                $row[] = ['pair' => $pair, 'span' => $merged];
            } else {
                $row[] = $fill($merged);
                $rows[] = $row;
                $row = [];
                $rest = $columns;
            }
        }

        return $rows;
    }

    /**
     * An id for example `ispa-switch-4f2a9c-3`: a part that is the same for the whole response, then a serial number. The serial
     * starts again in every request, so without that part a fragment added to a page later (an AJAX modal, a "load more" block)
     * would carry the ids that are on the page already.
     */
    public static function id(string $prefix): string
    {
        self::$response ??= bin2hex(random_bytes(3));

        return 'ispa-'.$prefix.'-'.self::$response.'-'.(++self::$serial);
    }

    /**
     * A list prop as a list of arrays: takes an array, a Collection or any iterable, whose items are arrays, models or plain
     * objects. Anything else in the list is left out.
     *
     * @return list<array<array-key, mixed>>
     */
    public static function rows(mixed $items): array
    {
        $rows = [];
        foreach (is_iterable($items) ? $items : [] as $item) {
            $item = match (true) {
                $item instanceof \Illuminate\Contracts\Support\Arrayable => $item->toArray(),
                is_object($item) => get_object_vars($item),
                default => $item,
            };
            if (is_array($item)) {
                $rows[] = $item;
            }
        }

        return $rows;
    }

    /**
     * The address when it is safe to put in `href`, else null: empty text and the schemes that run code (`javascript:`, `vbscript:`,
     * `data:`) are dropped. Browsers ignore control characters and spaces around and inside a scheme, so they are removed before the
     * check. The same as `safeHref` in `packages/core/src/safe.ts`.
     */
    public static function safeHref(mixed $value): ?string
    {
        if (! is_string($value) && ! $value instanceof \Stringable) {
            return null;
        }
        $bare = (string) preg_replace('/[\x00-\x20]+/', '', (string) $value);

        return $bare === '' || preg_match('/^(?:javascript|vbscript|data):/i', $bare) ? null : trim((string) $value);
    }

    /**
     * The colour when it is a hex colour (3, 4, 6 or 8 digits) or an `rgb()`/`rgba()` of plain numbers, else null, so the text cannot carry
     * a second declaration into a `style` attribute. The same as `cssColor` in `packages/core/src/safe.ts`.
     */
    public static function cssColor(mixed $value): ?string
    {
        $text = is_string($value) || $value instanceof \Stringable ? trim((string) $value) : '';

        return preg_match('/^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([\d\s.,%\/]+\))$/iD', $text) ? $text : null;
    }

    /** The application locale as a BCP 47 tag (`vi`, `en-US`). */
    public static function locale(): string
    {
        return str_replace('_', '-', app()->getLocale());
    }

    /** SVG path of a registered icon (`config('ispa-element.icons')`); an unknown name gives `reload-alert`. */
    public static function icon(string $name): ?string
    {
        $icons = (array) config('ispa-element.icons', []);

        return $icons[$name] ?? $icons['reload-alert'] ?? null;
    }

    /**
     * Format a number the way `new Intl.NumberFormat($locale, $options).format($number)` does.
     *
     * Supported options: `style` (decimal, percent, currency), `currency`, `notation` (compact),
     * `minimumFractionDigits`, `maximumFractionDigits`, `useGrouping`. Other options are ignored.
     *
     * @param  array<string, mixed>  $options
     */
    public static function formatNumber(int|float $number, array $options = [], ?string $locale = null): string
    {
        $locale ??= self::locale();
        $style = $options['style'] ?? 'decimal';
        $compact = ($options['notation'] ?? '') === 'compact';

        $configure = function (NumberFormatter $formatter) use ($options): NumberFormatter {
            // `Intl.NumberFormat` rounds a half away from zero; ICU's own default is to the even neighbour.
            $formatter->setAttribute(NumberFormatter::ROUNDING_MODE, NumberFormatter::ROUND_HALFUP);
            if (isset($options['minimumFractionDigits'])) {
                $formatter->setAttribute(NumberFormatter::MIN_FRACTION_DIGITS, (int) $options['minimumFractionDigits']);
            }
            if (isset($options['maximumFractionDigits'])) {
                $formatter->setAttribute(NumberFormatter::MAX_FRACTION_DIGITS, (int) $options['maximumFractionDigits']);
            }
            if (($options['useGrouping'] ?? true) === false) {
                $formatter->setAttribute(NumberFormatter::GROUPING_USED, 0);
            }

            return $formatter;
        };

        if ($style === 'currency') {
            $currency = (string) ($options['currency'] ?? 'USD');
            if (! $compact) {
                return (string) $configure(new NumberFormatter($locale, NumberFormatter::CURRENCY))->formatCurrency($number, $currency);
            }
            // ICU's C API has no compact currency style: the compact number takes the place of the zero in the
            // locale's currency pattern ("0 ₫", "$0").
            $shell = new NumberFormatter($locale, NumberFormatter::CURRENCY);
            $shell->setAttribute(NumberFormatter::MIN_FRACTION_DIGITS, 0);
            $shell->setAttribute(NumberFormatter::MAX_FRACTION_DIGITS, 0);
            $value = (string) $configure(new NumberFormatter($locale, self::COMPACT_SHORT))->format($number);

            return implode($value, explode('0', (string) $shell->formatCurrency(0, $currency), 2));
        }

        $formatter = new NumberFormatter($locale, match (true) {
            $compact => self::COMPACT_SHORT,
            $style === 'percent' => NumberFormatter::PERCENT,
            default => NumberFormatter::DECIMAL,
        });

        return (string) $configure($formatter)->format($number);
    }

    /**
     * Split a formatted number into characters. Digits carry their value so each can be an odometer column;
     * separators, signs and currency marks have `digit` null. The PHP twin of `odometerDigits` in the core package.
     *
     * @return list<array{char: string, digit: int|null}>
     */
    public static function digits(string $formatted): array
    {
        return array_map(
            fn (string $char) => ['char' => $char, 'digit' => strlen($char) === 1 && ctype_digit($char) ? (int) $char : null],
            mb_str_split($formatted),
        );
    }

    /**
     * Everything the stat tile shows, worked out from its props. The PHP twin of the computed values in
     * `i-stat-tile.vue`.
     *
     * @param  array<string, mixed>  $props
     * @return array{main: string, unit: string, before: bool, full: string|null, zero: bool, delta: float|int|null, deltaText: string, deltaIcon: string, deltaClass: string, meter: float|int|null}
     */
    public static function stat(array $props): array
    {
        $value = $props['value'];
        $numeric = ($value === null || $value === '' || ! is_numeric($value)) ? null : $value + 0;

        $format = function (int|float|null $n, bool $compact) use ($props, $value): string {
            if ($n === null) {
                return (string) ($value ?? '-');
            }
            if ($props['format'] === 'percent') {
                return self::formatNumber($n, ['maximumFractionDigits' => 1]).'%';
            }
            // Compact notation applies from one million up.
            $options = $compact && abs($n) >= 1_000_000
                ? ['notation' => 'compact', 'maximumFractionDigits' => 1]
                : ['maximumFractionDigits' => $props['format'] === 'number' ? (int) $props['fractionDigits'] : 0];
            if ($props['format'] === 'currency') {
                $options += ['style' => 'currency', 'currency' => (string) $props['currency']];
            }

            return self::formatNumber($n, $options);
        };

        $final = $format($numeric, (bool) $props['compact']);
        $full = $format($numeric, false);

        // The figure and a muted unit (currency symbol or %).
        $main = $final;
        $unit = '';
        $before = false;
        if (preg_match('/^(.*?)\s*(₫|%|VND|đ)$/u', $final, $match)) {
            [$main, $unit] = [$match[1], $match[2]];
        } elseif (preg_match('/^(₫|\$|€)\s*(.*)$/u', $final, $match)) {
            [$main, $unit, $before] = [$match[2], $match[1], true];
        }

        // The change in percent: the `delta` prop, else derived from `previous`, else none.
        $delta = null;
        if (is_numeric($props['delta'])) {
            $delta = round($props['delta'] + 0, 1);
        } elseif (is_numeric($props['previous']) && $props['previous'] > 0 && $numeric !== null) {
            $delta = round((($numeric - $props['previous']) / $props['previous']) * 100, 1);
        }
        // Rounded to the one decimal shown, so a change that reads 0% has no sign, arrow or colour.
        $d = $delta ?? 0;
        $good = $props['reverse'] ? $d < 0 : $d > 0;
        $meter = is_numeric($props['meter']) ? min(100, max(0, $props['meter'] + 0)) : null;

        return [
            'main' => $main,
            'unit' => $unit,
            'before' => $before,
            'full' => $final === $full ? null : $full,
            'zero' => $numeric !== null && (float) $numeric === 0.0,
            'delta' => $delta,
            'deltaText' => ($d > 0 ? '+' : ($d < 0 ? '-' : '')).self::formatNumber(abs($d), ['maximumFractionDigits' => 1]).'%',
            'deltaIcon' => $d > 0 ? 'arrow-up' : ($d < 0 ? 'arrow-down' : ''),
            'deltaClass' => $d == 0 ? 'neutral' : ($good ? 'good' : 'bad'),
            'meter' => $meter,
        ];
    }
}
