<?php

namespace IspaTech\Element\Blade;

/**
 * Helpers for the `table` view: the PHP twins of the column and row logic in `i-table.vue` and in the core package's
 * `table.ts` (`nextSortOrder`, `rowKeyOf`, `pageRecords`). Columns have the Vue shape (`title`, `dataIndex`, `key`,
 * `children`, ...) as arrays.
 */
final class Tables
{
    /** The key of a column: its `key`, else its `dataIndex` (a path joins with dots), else its position. */
    public static function columnKey(array $column, int $index): string
    {
        $key = $column['key'] ?? null;
        if ($key === null) {
            $path = $column['dataIndex'] ?? null;
            $key = is_array($path) ? implode('.', $path) : $path;
        }

        return (string) ($key ?? 'col-'.$index);
    }

    public static function isGroup(array $column): bool
    {
        return is_array($column['children'] ?? null) && $column['children'] !== [];
    }

    /** The leaf columns, in order: the columns of the body. */
    public static function leaves(array $columns): array
    {
        $out = [];
        foreach ($columns as $column) {
            array_push($out, ...(self::isGroup($column) ? self::leaves($column['children']) : [$column]));
        }

        return $out;
    }

    /**
     * A grouped header: a group spans its leaves, a leaf spans the rows below it.
     *
     * @return list<list<array{column: array, leaf: int, colSpan: int, rowSpan: int}>>
     */
    public static function headerRows(array $columns): array
    {
        $depth = function (array $columns) use (&$depth): int {
            $max = 1;
            foreach ($columns as $column) {
                $max = max($max, self::isGroup($column) ? 1 + $depth($column['children']) : 1);
            }

            return $max;
        };
        $total = $depth($columns);
        $rows = array_fill(0, $total, []);
        $leaf = 0;
        $walk = function (array $columns, int $level) use (&$walk, &$rows, &$leaf, $total): void {
            foreach ($columns as $column) {
                if (self::isGroup($column)) {
                    $rows[$level][] = ['column' => $column, 'leaf' => -1, 'colSpan' => count(self::leaves($column['children'])), 'rowSpan' => 1];
                    $walk($column['children'], $level + 1);
                } else {
                    $rows[$level][] = ['column' => $column, 'leaf' => $leaf++, 'colSpan' => 1, 'rowSpan' => $total - $level];
                }
            }
        };
        $walk($columns, 0);

        return $rows;
    }

    /** 'left', 'right' or null: the side a column sticks to. */
    public static function fixedSide(array $column): ?string
    {
        $fixed = $column['fixed'] ?? null;

        return $fixed === 'right' ? 'right' : ($fixed === true || $fixed === 'left' ? 'left' : null);
    }

    /** A number or numeric string is pixels; any other string is a CSS length as it is. */
    public static function cssLength(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return is_numeric($value) ? $value.'px' : (string) $value;
    }

    /** The pixels of a width, for the offsets of sticky cells; 0 when it is not a plain pixel length. */
    public static function pixels(mixed $value): float
    {
        return is_numeric($value) ? (float) $value : (preg_match('/^([\d.]+)px$/', (string) $value, $m) ? (float) $m[1] : 0.0);
    }

    /** The next sort order after a click: ascend, descend, then none (the column's `sortDirections` set the cycle). */
    public static function nextOrder(?string $current, array $directions = ['ascend', 'descend']): ?string
    {
        $cycle = [...$directions, null];
        $at = array_search($current, $cycle, true);

        return $cycle[(($at === false ? -1 : $at) + 1) % count($cycle)];
    }

    /** The key of a record: the field `$rowKey` of it, else its position (under the key of its parent, in a tree). */
    public static function rowKey(mixed $record, int $index, string $rowKey, ?string $parent = null): string
    {
        $value = data_get($record, $rowKey);

        return (string) ($value ?? ($parent === null ? $index : $parent.'-'.$index));
    }

    /**
     * The records of one page, as `pageRecords` in the core package cuts them: with a `total` above the number of records
     * (a server page) the records are the page unless there are more than a page of them.
     */
    public static function page(array $records, int $current, int $pageSize, int $total): array
    {
        $start = ($current - 1) * $pageSize;
        if (count($records) < $total) {
            return count($records) > $pageSize ? array_slice($records, $start, $pageSize) : $records;
        }

        return array_slice($records, $start, $pageSize);
    }

    /** What a cell shows when no closure draws it: scalars as text, objects as JSON, nothing as an empty string. */
    public static function text(mixed $value): string
    {
        return $value === null ? '' : (is_scalar($value) ? (string) $value : (string) json_encode($value));
    }

    /**
     * What `@ispaCell('key')` compiles to: gives the function to the table whose tag is open. Compiled pages call this with these arguments, and the
     * function with a record, a value and an index: keep both as they are.
     */
    public static function cell(\Illuminate\Contracts\View\Factory $env, string $key, \Closure $draw): void
    {
        if (property_exists($env, 'componentStack')) {
            $stack = \Closure::bind(fn (): array => $this->componentStack, $env, $env::class)();
            if (end($stack) !== hash('xxh128', 'ispa').'::table') {
                throw new \LogicException("@ispaCell('{$key}') has to stand directly inside the tag of <x-ispa::table>, not in another component.");
            }
        }
        $env->slot('cell:'.$key, $draw);
    }
}
