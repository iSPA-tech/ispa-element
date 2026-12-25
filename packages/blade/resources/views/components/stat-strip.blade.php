{{--
  What it does: One bordered band of stat tiles separated by hairlines, for overview pages.
  How to use it: props cols (2-6, the columns at the widest breakpoint); slots default (`<x-ispa::stat-tile>`s). Tiles inside drop their own border and radius.
  Footprint: fluid.
  Vue twin: i-stat-strip.
--}}
@props(['cols' => 6])
@php
    // On the two-column phone layout an odd last tile spans both columns, so no empty cell is left in the band.
    $oddLast = '[&>:last-child:nth-child(odd)]:col-span-2';
    $columns = [
        2 => 'grid-cols-2',
        3 => 'grid-cols-1 sm:grid-cols-3',
        4 => "grid-cols-2 lg:grid-cols-4 {$oddLast} lg:[&>:last-child:nth-child(odd)]:col-span-1",
        5 => "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 {$oddLast} sm:[&>:last-child:nth-child(odd)]:col-span-1",
        6 => "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 {$oddLast} sm:[&>:last-child:nth-child(odd)]:col-span-1",
    ];
    // Each cell draws a line around itself: the next one covers the line between them and draws its own there. The strip clips the outer ones.
    $tiles = '[&>*]:rounded-none! [&>*]:border-0! [&>*]:shadow-[0_0_0_1px_var(--color-border)]!';
@endphp
<div {{ $attributes->class(['i-stat-strip grid overflow-hidden rounded-xl border border-border bg-surface', $columns[(int) $cols] ?? $columns[6], $tiles]) }} data-testid="stat-strip">
    {{ $slot }}
</div>
