<?php

namespace IspaTech\Element\Blade;

use DateTimeImmutable;
use DateTimeInterface;
use IntlDateFormatter;

/**
 * What the four picker views share: the dayjs-token formatter and parser of core `calendar.ts` in PHP (so the first
 * render shows the same text Alpine writes), the display format for a language, the `time` config, the refill of a
 * field from `old()`, and the list of disabled dates the Alpine panel reads.
 *
 * No dayjs here: a value is a string in `value-format` (`YYYY-MM-DD` for a date, `HH:mm:ss` for a time).
 */
final class Pickers
{
    /** The text a field shows for each picker, when `format` is empty. */
    public const DISPLAY = ['date' => 'YYYY-MM-DD', 'week' => 'GGGG-[W]WW', 'month' => 'YYYY-MM', 'quarter' => 'YYYY-[Q]Q', 'year' => 'YYYY'];

    /** The same, on a Vietnamese page: day first, as people write it. */
    public const DISPLAY_VI = ['date' => 'DD/MM/YYYY', 'week' => 'GGGG-[W]WW', 'month' => 'MM/YYYY', 'quarter' => '[Quý] Q/YYYY', 'year' => 'YYYY'];

    public const TIME_DEFAULTS = ['format' => 'HH:mm:ss', 'use12Hours' => false, 'hourStep' => 1, 'minuteStep' => 1, 'secondStep' => 1];

    /** Classes the Alpine panel puts on the parts it builds; written on the panel as `data-cls-*` so a Blade site's Tailwind sees them. */
    public const CLASSES = [
        'row' => 'grid grid-cols-7 gap-y-0.5',
        'weekday' => 'flex min-h-8 min-w-0 items-center justify-center text-xs font-medium text-ink-faint',
        // Large text in a narrow panel shows the one-letter name: the short names would run into each other.
        'weekday-short' => '@max-[16rem]:hidden',
        'weekday-narrow' => 'hidden @max-[16rem]:inline',
        'cell' => 'flex min-h-8 min-w-0 cursor-pointer items-center justify-center rounded-md text-ink outline-0 not-aria-selected:not-aria-disabled:hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus',
        'cell-block' => 'px-2',
        'outside' => 'text-ink-faint',
        'range' => 'bg-primary-soft',
        'selected' => 'bg-primary text-on-primary hover:bg-primary-hover',
        'today' => 'inset-ring inset-ring-primary-mark',
        'blocked' => 'cursor-not-allowed text-ink-faint opacity-50 hover:bg-transparent',
        'grid-months' => 'grid grid-cols-3 gap-y-1',
        'grid-quarters' => 'grid grid-cols-4 gap-y-1',
        'grid-days' => 'grid gap-y-0.5',
        'option' => 'flex min-h-8 cursor-pointer items-center justify-center rounded-md px-2 text-ink tabular-nums outline-0 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus',
        'option-selected' => 'bg-primary-soft font-semibold text-primary-ink',
        'column' => 'max-h-56 min-w-10 flex-1 overflow-y-auto',
        'active-input' => 'font-semibold',
    ];

    /** The calendar header: an icon button, and a button that opens the month or the year grid. */
    public const HEAD = 'flex size-8 cursor-pointer items-center justify-center rounded-md text-ink-muted outline-0 hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-focus';

    public const LABEL = 'cursor-pointer rounded-md px-2 py-1 text-sm font-semibold text-ink outline-0 hover:text-primary-ink focus-visible:outline-2 focus-visible:outline-focus';

    /** A button in the panel (Today, OK, a preset). */
    public const BUTTON = 'min-h-7 cursor-pointer rounded-md px-2 text-sm outline-0 focus-visible:outline-2 focus-visible:outline-focus';

    /** The panel: the same layer as a select (fixed, fades in, expressive pop-in and glass). */
    public const PANEL = 'i-picker-panel fixed top-0 left-0 z-2100 max-w-[calc(100vw-1rem)] animate-fade-in overflow-x-auto not-data-placement:invisible rounded-lg bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border '
        .'expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left '
        .'depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift';

    public const PADDING = ['xs' => 'pl-2 pr-1.5', 'sm' => 'pl-2 pr-1.5', 'base' => 'pl-[11px] pr-2', 'md' => 'pl-3 pr-2', 'lg' => 'pl-3 pr-2.5'];

    /** The line under the field with the reason why a text or a choice was not taken. While the root has `data-noted`, the field keeps its height and the root grows. */
    public const ERROR = 'basis-full pt-1.5 text-xs text-danger-ink';

    public const ROOT = 'data-noted:h-auto data-noted:flex-wrap';

    public const FIELD_NOTED = [
        'xs' => 'h-full group-data-noted/picker:h-6',
        'sm' => 'h-full group-data-noted/picker:h-7',
        'base' => 'h-full group-data-noted/picker:h-8',
        'md' => 'h-full group-data-noted/picker:h-9',
        'lg' => 'h-full group-data-noted/picker:h-10',
    ];

    /** The script marks the input that it refuses. */
    public const FIELD_INVALID = 'has-[[aria-invalid=true]]:inset-ring-danger';

    private const TOKENS = '/\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|A|a|Q|WW|W|GGGG/';

    private const PARSE = [
        'YYYY' => '(\d{4})', 'YY' => '(\d{2})', 'MM' => '(\d{2})', 'M' => '(\d{1,2})', 'DD' => '(\d{2})', 'D' => '(\d{1,2})', 'HH' => '(\d{2})', 'H' => '(\d{1,2})',
        'hh' => '(\d{2})', 'h' => '(\d{1,2})', 'mm' => '(\d{2})', 'm' => '(\d{1,2})', 'ss' => '(\d{2})', 's' => '(\d{1,2})', 'A' => '([AaPp][Mm])', 'a' => '([AaPp][Mm])', 'Q' => '([1-4])',
    ];

    public static function isVietnamese(): bool
    {
        return str_starts_with(strtolower(Support::locale()), 'vi');
    }

    /** The text format: `format` when set, else the default of the picker (with the time columns, the date and the time). */
    public static function displayFormat(string $picker, string $format, ?array $time): string
    {
        if ($format !== '') {
            return $format;
        }
        $table = self::isVietnamese() ? self::DISPLAY_VI : self::DISPLAY;
        if ($time !== null) {
            return $table['date'].' '.$time['format'];
        }

        return $table[$picker] ?? $table['date'];
    }

    /** `show-time` as a config (`true` or an array of options), or null when off or when the picker is not `date`. */
    public static function timeConfig(mixed $showTime, string $picker): ?array
    {
        if (! $showTime || $picker !== 'date') {
            return null;
        }
        $config = self::TIME_DEFAULTS;
        foreach (is_array($showTime) ? $showTime : [] as $key => $value) {
            if (array_key_exists($key, $config) && $value !== null) {
                $config[$key] = $value;
            }
        }
        $config['format'] = (string) $config['format'];

        return $config;
    }

    /** The format of the value that is posted: `value-format`, else the date, or the date and the time with the time columns. */
    public static function valueFormat(string $valueFormat, ?array $time): string
    {
        return $valueFormat !== '' ? $valueFormat : ($time !== null ? 'YYYY-MM-DD '.$time['format'] : 'YYYY-MM-DD');
    }

    public static function format(DateTimeInterface $d, string $format, ?string $locale = null): string
    {
        $locale ??= Support::locale();
        $h12 = ((int) $d->format('G')) % 12 ?: 12;
        $month = fn (string $pattern): string => (string) (new IntlDateFormatter($locale, IntlDateFormatter::NONE, IntlDateFormatter::NONE, $d->getTimezone()->getName(), null, $pattern))->format($d);

        return (string) preg_replace_callback(self::TOKENS, function (array $m) use ($d, $h12, $month): string {
            if (isset($m[1])) {
                return $m[1];
            }

            return match ($m[0]) {
                'YYYY' => str_pad($d->format('Y'), 4, '0', STR_PAD_LEFT),
                'YY' => $d->format('y'),
                'MMMM' => $month('MMMM'),
                'MMM' => $month('MMM'),
                'MM' => $d->format('m'),
                'M' => $d->format('n'),
                'DD' => $d->format('d'),
                'D' => $d->format('j'),
                'HH' => $d->format('H'),
                'H' => $d->format('G'),
                'hh' => str_pad((string) $h12, 2, '0', STR_PAD_LEFT),
                'h' => (string) $h12,
                'mm' => $d->format('i'),
                'm' => (string) (int) $d->format('i'),
                'ss' => $d->format('s'),
                's' => (string) (int) $d->format('s'),
                'A' => (int) $d->format('G') < 12 ? 'AM' : 'PM',
                'a' => (int) $d->format('G') < 12 ? 'am' : 'pm',
                'Q' => (string) (intdiv((int) $d->format('n') - 1, 3) + 1),
                'WW' => $d->format('W'),
                'GGGG' => str_pad($d->format('o'), 4, '0', STR_PAD_LEFT),
                default => (string) (int) $d->format('W'),
            };
        }, $format);
    }

    /** Read `$text` written in `$format`; null when it does not fit or names a day that does not exist. Names and week numbers cannot be read back. */
    public static function parse(mixed $text, string $format): ?DateTimeImmutable
    {
        if (! is_string($text) || trim($text) === '') {
            return null;
        }
        $order = [];
        $source = '';
        $last = 0;
        preg_match_all(self::TOKENS, $format, $matches, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
        foreach ($matches as $m) {
            [$token, $at] = $m[0];
            $source .= preg_quote(substr($format, $last, $at - $last), '/');
            $last = $at + strlen($token);
            if (isset($m[1]) && $m[1][1] >= 0) {
                $source .= preg_quote($m[1][0], '/');
            } elseif (isset(self::PARSE[$token])) {
                $order[] = $token;
                $source .= self::PARSE[$token];
            } else {
                return null;
            }
        }
        $source .= preg_quote(substr($format, $last), '/');
        if (! preg_match('/^'.$source.'$/u', trim($text), $found)) {
            return null;
        }
        $v = [];
        foreach ($order as $i => $token) {
            $v[$token] = $found[$i + 1];
        }
        $num = function (string ...$names) use ($v): ?int {
            foreach ($names as $name) {
                if (isset($v[$name])) {
                    return (int) $v[$name];
                }
            }

            return null;
        };
        $now = new DateTimeImmutable;
        $hasDate = (bool) array_intersect(['YYYY', 'YY', 'MM', 'M', 'DD', 'D', 'Q'], array_keys($v));
        $year = $num('YYYY') ?? (isset($v['YY']) ? 2000 + (int) $v['YY'] : null);
        $month = $num('MM', 'M') ?? (isset($v['Q']) ? ((int) $v['Q'] - 1) * 3 + 1 : null);
        $day = $num('DD', 'D');
        if (! $hasDate) {
            [$year, $month, $day] = [(int) $now->format('Y'), (int) $now->format('n'), (int) $now->format('j')];
        }
        $year ??= (int) $now->format('Y');
        $month ??= 1;
        $day ??= 1;
        $hour = $num('HH', 'H');
        $h12 = $num('hh', 'h');
        if ($hour === null && $h12 !== null) {
            $hour = ($h12 % 12) + (strtolower((string) ($v['A'] ?? $v['a'] ?? 'am')) === 'pm' ? 12 : 0);
        }
        $minute = $num('mm', 'm') ?? 0;
        $second = $num('ss', 's') ?? 0;
        if ($month < 1 || $month > 12 || $day < 1 || $day > (int) date('t', mktime(0, 0, 0, $month, 1, $year)) || ($hour ?? 0) > 23 || ($h12 ?? 0) > 12 || $minute > 59 || $second > 59) {
            return null;
        }

        return $now->setDate($year, $month, $day)->setTime($hour ?? 0, $minute, $second);
    }

    /**
     * The text and the posted value of one field, from a value (`old()` wins, as `Support::field` does): a string in
     * `value-format` is shown in `format`; a string already in `format` (what a form without JavaScript posted) is kept;
     * a date object (an Eloquent date cast) is written in `value-format` first; anything else is shown as it is and posts nothing.
     *
     * @return array{text: string, value: string}
     */
    public static function text(mixed $raw, string $valueFormat, string $format): array
    {
        if ($raw instanceof DateTimeInterface) {
            $raw = self::format($raw, $valueFormat);
        }
        if (! is_scalar($raw) || trim((string) $raw) === '') {
            return ['text' => '', 'value' => ''];
        }
        $raw = trim((string) $raw);
        if ($date = self::parse($raw, $valueFormat)) {
            return ['text' => self::format($date, $format), 'value' => self::format($date, $valueFormat)];
        }
        if ($date = self::parse($raw, $format)) {
            return ['text' => $raw, 'value' => self::format($date, $valueFormat)];
        }

        return ['text' => $raw, 'value' => ''];
    }

    /**
     * Disabled dates for the panel: ISO dates (`2026-12-25`) and `[from, to]` ranges of them, anything else dropped.
     *
     * @return list<string|array{0: string, 1: string}>
     */
    public static function disabledDates(mixed $dates): array
    {
        $iso = fn (mixed $v): ?string => is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : ($v instanceof DateTimeInterface ? $v->format('Y-m-d') : null);
        $out = [];
        foreach (is_array($dates) ? $dates : [] as $item) {
            if (is_array($item)) {
                $item = array_values($item);
                $from = $iso($item[0] ?? null);
                $to = $iso($item[1] ?? null);
                if ($from && $to) {
                    $out[] = [$from, $to];
                }
            } elseif ($day = $iso($item)) {
                $out[] = $day;
            }
        }

        return $out;
    }

    /**
     * The presets of a date picker: `[label, value]` items, the value an ISO string (or a date, or a pair of them for a range)
     * written in `value-format`. Items without a label or a value are dropped.
     *
     * @return list<array{label: string, value: string|list<string>}>
     */
    public static function presets(mixed $presets, string $valueFormat): array
    {
        $write = fn (mixed $v): ?string => $v instanceof DateTimeInterface ? self::format($v, $valueFormat) : (is_string($v) && $v !== '' ? $v : null);
        $out = [];
        foreach (is_array($presets) ? $presets : [] as $item) {
            if (! is_array($item) || ! isset($item['label']) || ! is_scalar($item['label']) || ! array_key_exists('value', $item)) {
                continue;
            }
            $value = is_array($item['value']) ? array_values(array_filter(array_map($write, $item['value']), fn ($v) => $v !== null)) : $write($item['value']);
            if ($value !== null && $value !== []) {
                $out[] = ['label' => (string) $item['label'], 'value' => $value];
            }
        }

        return $out;
    }

    /** An ISO date from a `min` or `max` prop (string or date), or null. */
    public static function bound(mixed $value): ?string
    {
        if ($value instanceof DateTimeInterface) {
            return $value->format('Y-m-d');
        }

        return is_string($value) && preg_match('/^\d{4}-\d{2}-\d{2}/', $value) ? substr($value, 0, 10) : null;
    }

    /** Render a partial of `resources/views/pickers` (the panel chrome the picker views share). */
    public static function partial(string $name, array $data = []): \Illuminate\Support\HtmlString
    {
        return new \Illuminate\Support\HtmlString(view()->file(__DIR__.'/../resources/views/pickers/'.$name.'.blade.php', $data)->render());
    }

    /** The width utility of the root: the default, unless the page's own class sets one. */
    public static function width(string $pageClass, string $default): string
    {
        return preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', $pageClass) ? '' : $default;
    }

    /** A bare attribute (`disabled`) arrives as true; `false` and 'false' mean off. */
    public static function on(mixed $flag): bool
    {
        return ! in_array($flag, [false, null, 'false', 0, '0'], true);
    }

    /** The `data-cls-*` attributes of the panel. */
    public static function classAttributes(): string
    {
        $out = '';
        foreach (self::CLASSES as $name => $classes) {
            $out .= ' data-cls-'.$name.'="'.e($classes).'"';
        }

        return $out;
    }
}
