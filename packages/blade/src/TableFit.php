<?php

namespace IspaTech\Element\Blade;

/** A table that fits its box: the sizes, the labels and the tracks. Its utilities are in `resources/views/classes/table-fit.php`. */
final class TableFit
{
    private const FOLDS = ['md', 'lg'];

    /** The utilities, by set. */
    public static function classes(): array
    {
        static $classes;

        return $classes ??= require __DIR__.'/../resources/views/classes/table-fit.php';
    }

    /** `true` and an attribute without a value are `sm`. */
    public static function stack(mixed $asked): ?string
    {
        return $asked === true || $asked === '' ? 'sm' : (is_string($asked) && in_array($asked, ['sm', ...self::FOLDS], true) ? $asked : null);
    }

    /** The widest size at which a column folds. */
    public static function widest(array $columns): ?string
    {
        foreach (array_reverse(self::FOLDS) as $size) {
            foreach ($columns as $column) {
                if (($column['fold'] ?? null) === $size) {
                    return $size;
                }
            }
        }

        return null;
    }

    /** The label of a value: `label`, else the title. `false` is none, and so is markup, which has to be named with `label`. */
    public static function label(array $column): ?string
    {
        $text = $column['label'] ?? $column['title'] ?? null;

        return ($column['label'] ?? null) === false || ! is_scalar($text) || (string) $text === '' ? null : (string) $text;
    }

    /** The tracks of the columns that stay below each size, as `tableTracks` of the core. */
    public static function tracks(array $columns, array $start): string
    {
        $out = [];
        foreach (self::FOLDS as $at => $size) {
            $staying = array_filter($columns, fn ($column) => ! in_array($column['fold'] ?? null, array_slice(self::FOLDS, $at), true));
            $open = array_filter($staying, fn ($column) => ! isset($column['width'])) !== [];
            $tracks = array_map(fn ($column) => 'minmax('.(! empty($column['ellipsis']) ? '0' : 'min-content').', '.($open && isset($column['width']) ? Tables::cssLength($column['width']) : 'auto').')', $staying);
            $out[] = "--ispa-table-{$size}:".implode(' ', [...$start, ...$tracks]);
        }

        return implode(';', $out);
    }
}
