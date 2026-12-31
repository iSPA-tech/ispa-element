<?php

namespace IspaTech\Element\Blade;

/**
 * The utilities of a table that fits its box, as in `packages/core/src/recipes/table-fit.ts`: a test compares the two. They are written
 * out in full, because Tailwind finds classes as literal text.
 */
final class TableFit
{
    public const BOX = '[container:ispa-table_var(--ispa-table-stack,)_var(--ispa-table-fold,)/inline-size]';

    public const BOX_STACK = [
        'sm' => '[--ispa-table-stack:ispa-table-stack-sm]',
        'md' => '[--ispa-table-stack:ispa-table-stack-md]',
        'lg' => '[--ispa-table-stack:ispa-table-stack-lg]',
        'xl' => '[--ispa-table-stack:ispa-table-stack-xl]',
    ];

    public const BOX_FOLD = [
        'md' => '[--ispa-table-fold:ispa-table-fold-md]',
        'lg' => '[--ispa-table-fold:ispa-table-fold-lg]',
        'xl' => '[--ispa-table-fold:ispa-table-fold-xl]',
    ];

    public const PAD = [
        'large' => '[--ispa-table-pad:16px]',
        'middle' => '[--ispa-table-pad:8px]',
        'small' => '[--ispa-table-pad:8px]',
    ];

    public const INSET = [
        'none' => '[--ispa-table-inset:0px]',
        'choice' => '[--ispa-table-inset:32px]',
        'expand' => '[--ispa-table-inset:48px]',
        'both' => '[--ispa-table-inset:80px]',
    ];

    public const START = [
        'choice' => 'table-stacked:start-0 table-stacked:w-8',
        'expand' => 'table-stacked:start-0 table-stacked:w-12',
        'after' => 'table-stacked:start-12 table-stacked:w-8',
    ];

    public const STACK = [
        'table' => 'table-stacked:block table-stacked:w-full! table-stacked:min-w-0!',
        'columns' => 'table-stacked:hidden',
        'thead' => 'table-stacked:block',
        'thead-quiet' => 'table-stacked:sr-only',
        'head-row' => 'table-stacked:relative table-stacked:flex table-stacked:flex-wrap table-stacked:items-center table-stacked:gap-2 table-stacked:border-b table-stacked:border-border table-stacked:bg-surface-sunken table-stacked:px-(--ispa-table-pad,8px) table-stacked:py-2',
        'tbody' => 'table-stacked:block',
        'row' => 'table-stacked:relative table-stacked:block table-stacked:border-b table-stacked:border-border table-stacked:py-2 table-stacked:hover:bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))] table-stacked:aria-selected:bg-primary-soft',
        'head' => 'table-stacked:sr-only table-stacked:before:hidden',
        'head-sort' => 'table-stacked:relative table-stacked:inset-auto! table-stacked:block table-stacked:w-auto table-stacked:rounded-md table-stacked:border table-stacked:border-border-strong table-stacked:bg-surface table-stacked:px-2 table-stacked:py-1 table-stacked:before:hidden',
        'head-choice' => 'table-stacked:static table-stacked:-ms-(--ispa-table-pad,8px) table-stacked:block table-stacked:border-b-0 table-stacked:bg-transparent table-stacked:p-0 table-stacked:text-center',
        'cell' => 'table-stacked:static table-stacked:flow-root table-stacked:border-b-0 table-stacked:bg-transparent table-stacked:py-1 table-stacked:pe-(--ispa-table-pad,8px) table-stacked:text-start table-stacked:whitespace-normal table-stacked:empty:hidden table-stacked:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px))]',
        'cell-label' => 'table-stacked:static table-stacked:flow-root table-stacked:border-b-0 table-stacked:bg-transparent table-stacked:py-1 table-stacked:pe-(--ispa-table-pad,8px) table-stacked:text-start table-stacked:whitespace-normal table-stacked:empty:hidden table-stacked:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px)+var(--ispa-table-label,7.5rem))] table-stacked:before:float-start table-stacked:before:-ms-[var(--ispa-table-label,7.5rem)] table-stacked:before:w-[var(--ispa-table-label,7.5rem)] table-stacked:before:pe-3 table-stacked:before:font-normal table-stacked:before:break-words table-stacked:before:text-ink-muted table-stacked:before:content-[attr(data-label)]',
        'cell-start' => 'table-stacked:absolute table-stacked:top-0 table-stacked:block table-stacked:border-b-0 table-stacked:bg-transparent! table-stacked:px-0 table-stacked:py-3 table-stacked:text-center',
        'cell-full' => 'table-stacked:block table-stacked:border-b-0',
    ];

    public const FOLD = [
        'table' => 'table-folded:grid table-folded:w-full! table-folded:min-w-0! table-fold-xl:grid-cols-(--ispa-table-xl) table-fold-lg:grid-cols-(--ispa-table-lg) table-fold-md:grid-cols-(--ispa-table-md)',
        'columns' => 'table-folded:hidden',
        'part' => 'table-folded:col-span-full table-folded:grid table-folded:grid-cols-subgrid',
        'row' => 'table-folded:relative table-folded:col-span-full table-folded:grid table-folded:grid-cols-subgrid table-folded:border-b table-folded:border-border',
        'head' => 'table-folded:relative table-folded:inset-auto! table-folded:row-start-1 table-folded:before:hidden',
        'cell' => 'table-folded:static table-folded:row-start-1 table-folded:content-center table-folded:border-b-0',
        'cell-full' => 'table-folded:col-span-full table-folded:border-b-0',
    ];

    public const FOLD_COLUMN = [
        'md' => [
            'cell-label' => 'table-fold-md:row-auto table-fold-md:col-span-full table-fold-md:flow-root table-fold-md:pt-0 table-fold-md:text-start table-fold-md:whitespace-normal table-fold-md:empty:hidden table-fold-md:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px)+var(--ispa-table-label,7.5rem))] table-fold-md:before:float-start table-fold-md:before:-ms-[var(--ispa-table-label,7.5rem)] table-fold-md:before:w-[var(--ispa-table-label,7.5rem)] table-fold-md:before:pe-3 table-fold-md:before:font-normal table-fold-md:before:break-words table-fold-md:before:text-ink-muted table-fold-md:before:content-[attr(data-label)]',
            'cell' => 'table-fold-md:row-auto table-fold-md:col-span-full table-fold-md:flow-root table-fold-md:pt-0 table-fold-md:text-start table-fold-md:whitespace-normal table-fold-md:empty:hidden table-fold-md:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px))]',
            'head' => 'table-fold-md:sr-only',
            'head-sort' => 'table-fold-md:row-auto table-fold-md:col-span-full table-fold-md:pt-0',
        ],
        'lg' => [
            'cell-label' => 'table-fold-lg:row-auto table-fold-lg:col-span-full table-fold-lg:flow-root table-fold-lg:pt-0 table-fold-lg:text-start table-fold-lg:whitespace-normal table-fold-lg:empty:hidden table-fold-lg:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px)+var(--ispa-table-label,7.5rem))] table-fold-lg:before:float-start table-fold-lg:before:-ms-[var(--ispa-table-label,7.5rem)] table-fold-lg:before:w-[var(--ispa-table-label,7.5rem)] table-fold-lg:before:pe-3 table-fold-lg:before:font-normal table-fold-lg:before:break-words table-fold-lg:before:text-ink-muted table-fold-lg:before:content-[attr(data-label)]',
            'cell' => 'table-fold-lg:row-auto table-fold-lg:col-span-full table-fold-lg:flow-root table-fold-lg:pt-0 table-fold-lg:text-start table-fold-lg:whitespace-normal table-fold-lg:empty:hidden table-fold-lg:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px))]',
            'head' => 'table-fold-lg:sr-only',
            'head-sort' => 'table-fold-lg:row-auto table-fold-lg:col-span-full table-fold-lg:pt-0',
        ],
        'xl' => [
            'cell-label' => 'table-fold-xl:row-auto table-fold-xl:col-span-full table-fold-xl:flow-root table-fold-xl:pt-0 table-fold-xl:text-start table-fold-xl:whitespace-normal table-fold-xl:empty:hidden table-fold-xl:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px)+var(--ispa-table-label,7.5rem))] table-fold-xl:before:float-start table-fold-xl:before:-ms-[var(--ispa-table-label,7.5rem)] table-fold-xl:before:w-[var(--ispa-table-label,7.5rem)] table-fold-xl:before:pe-3 table-fold-xl:before:font-normal table-fold-xl:before:break-words table-fold-xl:before:text-ink-muted table-fold-xl:before:content-[attr(data-label)]',
            'cell' => 'table-fold-xl:row-auto table-fold-xl:col-span-full table-fold-xl:flow-root table-fold-xl:pt-0 table-fold-xl:text-start table-fold-xl:whitespace-normal table-fold-xl:empty:hidden table-fold-xl:ps-[calc(var(--ispa-table-pad,8px)+var(--ispa-table-inset,0px))]',
            'head' => 'table-fold-xl:sr-only',
            'head-sort' => 'table-fold-xl:row-auto table-fold-xl:col-span-full table-fold-xl:pt-0',
        ],
    ];

    private const FOLDS = ['md', 'lg', 'xl'];

    /** `true` and an attribute without a value are `sm`. */
    public static function stack(mixed $asked): ?string
    {
        return $asked === true || $asked === '' ? 'sm' : (is_string($asked) && isset(self::BOX_STACK[$asked]) ? $asked : null);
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
