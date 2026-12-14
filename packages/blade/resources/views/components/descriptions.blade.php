{{--
  What it does: Read-only list of labels and values, laid out in a grid of columns.
  How to use it: props column, bordered, size; slots default (`<x-ispa::descriptions-item>`s).
  The columns are CSS: a number, or a map of screen name (xs, sm, md, lg, xl, xxl) to a number, `['xs' => 1, 'sm' => 2, 'md' => 3]`.
  The markup is a `<dl>`, so it reads the same without JavaScript. An item that asks for more columns than the screen has takes the whole row.
  Footprint: fluid, bordered cell padding 16px 24px (12px 24px middle, 8px 16px small); plain item gap 16px (12px, 8px); 14px text; 8px radius.
  Vue twin: i-descriptions.
--}}
@props([
    'column' => ['xxl' => 3, 'xl' => 3, 'lg' => 3, 'md' => 3, 'sm' => 2, 'xs' => 1],
    'bordered' => false,
    'size' => 'default',
])
@php
    // Literal class names so the Tailwind scanner finds them. xs is the base; xxl is Tailwind's 2xl.
    $grids = [
        'xs' => [1 => 'grid-cols-1', 2 => 'grid-cols-2', 3 => 'grid-cols-3', 4 => 'grid-cols-4', 5 => 'grid-cols-5', 6 => 'grid-cols-6'],
        'sm' => [1 => 'sm:grid-cols-1', 2 => 'sm:grid-cols-2', 3 => 'sm:grid-cols-3', 4 => 'sm:grid-cols-4', 5 => 'sm:grid-cols-5', 6 => 'sm:grid-cols-6'],
        'md' => [1 => 'md:grid-cols-1', 2 => 'md:grid-cols-2', 3 => 'md:grid-cols-3', 4 => 'md:grid-cols-4', 5 => 'md:grid-cols-5', 6 => 'md:grid-cols-6'],
        'lg' => [1 => 'lg:grid-cols-1', 2 => 'lg:grid-cols-2', 3 => 'lg:grid-cols-3', 4 => 'lg:grid-cols-4', 5 => 'lg:grid-cols-5', 6 => 'lg:grid-cols-6'],
        'xl' => [1 => 'xl:grid-cols-1', 2 => 'xl:grid-cols-2', 3 => 'xl:grid-cols-3', 4 => 'xl:grid-cols-4', 5 => 'xl:grid-cols-5', 6 => 'xl:grid-cols-6'],
        'xxl' => [1 => '2xl:grid-cols-1', 2 => '2xl:grid-cols-2', 3 => '2xl:grid-cols-3', 4 => '2xl:grid-cols-4', 5 => '2xl:grid-cols-5', 6 => '2xl:grid-cols-6'],
    ];
    $classes = [];
    if (is_numeric($column)) {
        $classes[] = $grids['xs'][max(1, min(6, (int) $column))];
    } else {
        $classes[] = $grids['xs'][max(1, min(6, (int) (((array) $column)['xs'] ?? 1)))];
        foreach (['sm', 'md', 'lg', 'xl', 'xxl'] as $screen) {
            if (isset(((array) $column)[$screen])) {
                $classes[] = $grids[$screen][max(1, min(6, (int) ((array) $column)[$screen]))];
            }
        }
    }
    $size = in_array($size, ['default', 'middle', 'small'], true) ? $size : 'default';
@endphp
<dl {{ $attributes->class([
    'i-descriptions group/descriptions grid text-sm text-ink',
    implode(' ', $classes),
    'gap-px overflow-hidden rounded-lg border border-border bg-border' => $bordered,
]) }} data-size="{{ $size }}" @if ($bordered) data-bordered @endif data-fixed="{{ is_numeric($column) ? 'true' : 'false' }}">
    {{ $slot }}
</dl>
