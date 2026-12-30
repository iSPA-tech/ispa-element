<?php

namespace IspaTech\Element\Blade;

/**
 * Helpers for the container components that read their children (`collapse` with `collapse-panel`, `tabs` with
 * `tab-panel`) and for the page list of `pagination`.
 *
 * A child draws nothing itself: it writes one marker comment, and the parent reads the markers back out of its
 * rendered slot, the same technique as `descriptions-item` (see `Support::pairMarker`). The child's own content is
 * inside the marker's payload, so a collapse inside a tab panel does not leak its markers to the tabs around it.
 */
final class Panels
{
    /** One child as a marker comment. `$data` must be JSON-encodable; `key` is the panel's id as text. */
    public static function marker(string $kind, array $data): string
    {
        return '<!--ispa-'.$kind.':'.base64_encode((string) json_encode($data)).'-->';
    }

    /**
     * The children of a rendered slot, in order. A child without a `key` gets its position.
     *
     * @return list<array<string, mixed>>
     */
    public static function read(string $kind, string $html): array
    {
        preg_match_all('/<!--ispa-'.preg_quote($kind, '/').':([A-Za-z0-9+\/=]+)-->/', $html, $matches);

        return array_map(function (string $encoded, int $index) {
            $panel = (array) json_decode((string) base64_decode($encoded), true);
            $key = $panel['key'] ?? null;
            $panel['key'] = $key === null || $key === '' ? (string) $index : (string) $key;

            return $panel;
        }, $matches[1], array_keys($matches[1]));
    }

    /** Keys as text, from one key or a list; keys are compared as text, as in the Vue twin. */
    public static function keys(mixed $value): array
    {
        if (is_array($value) || $value instanceof \Traversable) {
            return array_values(array_map('strval', [...$value]));
        }

        return is_string($value) || is_int($value) ? [(string) $value] : [];
    }

    /**
     * The current request's query with `$overrides` applied, as a `?a=b` string (empty when nothing is left).
     * A `null` override removes the param.
     *
     * @param  array<string, string|int|null>  $overrides
     */
    public static function query(array $overrides = []): string
    {
        $query = array_replace((array) request()->query(), $overrides);
        $query = array_filter($query, fn ($value) => $value !== null);

        return $query === [] ? '' : '?'.http_build_query($query);
    }

    /**
     * The current request's query as `[name, value]` pairs for hidden inputs, without the params in `$except`.
     * Nested params (`filter[a]=1`) keep their bracket names.
     *
     * @param  list<string>  $except
     * @return list<array{0: string, 1: string}>
     */
    public static function hiddenFields(array $except = []): array
    {
        $out = [];
        $walk = function (array $values, ?string $prefix) use (&$walk, &$out, $except) {
            foreach ($values as $name => $value) {
                $path = $prefix === null ? (string) $name : $prefix.'['.$name.']';
                if ($prefix === null && in_array($path, $except, true)) {
                    continue;
                }
                is_array($value) ? $walk($value, $path) : $out[] = [$path, (string) $value];
            }
        };
        $walk((array) request()->query(), null);

        return $out;
    }

    /**
     * The page after a new page size, never past the last one: `item` gives the page that holds the first item on screen, `page` keeps the
     * number of the page. The PHP twin of `pageAfterResize`.
     */
    public static function pageAfterResize(int $page, int $size, int $next, int $total, string $keep): int
    {
        $next = max(1, $next);
        $last = $total > 0 ? intdiv($total - 1, $next) + 1 : 1;

        return min($keep === 'item' ? intdiv(($page - 1) * $size, $next) + 1 : $page, $last);
    }

    /** The page numbers and jump marks of a pagination of the 0.x list. The PHP twin of `pageWindow`. */
    public static function pageWindow(int $current, int $pages, bool $less): array
    {
        $buffer = $less ? 1 : 2;
        if ($pages <= 3 + $buffer * 2) {
            return $pages > 0 ? range(1, $pages) : [];
        }
        $left = max(1, $current - $buffer);
        $right = min($current + $buffer, $pages);
        if ($current - 1 <= $buffer) {
            $right = 1 + $buffer * 2;
        }
        if ($pages - $current <= $buffer) {
            $left = $pages - $buffer * 2;
        }
        $out = range($left, $right);
        if ($current - 1 >= $buffer * 2 && $current !== 3) {
            array_unshift($out, 'prev');
        }
        if ($pages - $current >= $buffer * 2 && $current !== $pages - 2) {
            $out[] = 'next';
        }
        if ($left !== 1) {
            array_unshift($out, 1);
        }
        if ($right !== $pages) {
            $out[] = $pages;
        }

        return $out;
    }
}
