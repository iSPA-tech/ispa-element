{{--
  What it does: Bordered box that groups related content under an optional title bar.
  How to use it: props title, extra, size, bordered, loading, spotlight; slots default, title, extra.
  Footprint: fluid, bar at least 56px (38px small), padding 0 24px (0 12px small), title 16px semibold (14px small); body padding 24px (12px small); 8px radius, 1px border.
  Vue twin: i-card.
--}}
@props([
    'title' => '',
    'extra' => '',
    'size' => 'default',
    'bordered' => true,
    'loading' => false,
    'spotlight' => false,
])
@php
    $sizes = [
        'default' => ['head' => 'min-h-14 px-6', 'title' => 'text-base', 'body' => 'p-6'],
        'small' => ['head' => 'min-h-[38px] px-3', 'title' => 'text-sm', 'body' => 'p-3'],
    ];
    $look = $sizes[$size] ?? $sizes['default'];
    // A `title` or `extra` slot arrives in the same variable as the prop of that name; both print the same way.
    $hasTitle = filled((string) $title);
    $hasExtra = filled((string) $extra);
@endphp
<div {{ $attributes->class([
    'i-card rounded-lg bg-surface text-ink expressive:transition-transform expressive:duration-fast expressive:ease-smooth expressive:hover:-translate-y-0.5 depth:rounded-(--radius-card-x) depth:shadow-soft',
    'border border-border' => $bordered,
    // The option adds only classes under `expressive:` (plus the group marker, which has no style), so a card without
    // the motion switch looks exactly as it does without the option.
    'group/card expressive:relative expressive:isolate expressive:overflow-hidden' => $spotlight,
]) }} @if ($spotlight) x-data="ispaSpotlight" @endif @if ($loading) aria-busy="true" @endif>
    @if ($spotlight)
        <div data-part="spotlight" class="pointer-events-none absolute inset-0 -z-10 hidden rounded-[inherit] opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 expressive:pointer-fine:block" aria-hidden="true">
            <div data-part="spotlight-glow" class="absolute top-0 left-0 size-64 rounded-full bg-primary/20 blur-3xl [translate:calc(var(--x,50%)_-_50%)_calc(var(--y,0px)_-_50%)]"></div>
            <div data-part="spotlight-ring" class="absolute inset-0 rounded-[inherit] border border-primary/60 [mask-image:radial-gradient(180px_circle_at_var(--x,50%)_var(--y,0px),#000,transparent)]"></div>
        </div>
    @endif
    @if ($hasTitle || $hasExtra)
        <div class="flex items-center border-b border-border {{ $look['head'] }}" data-part="head">
            <div class="min-w-0 flex-1 truncate font-semibold {{ $look['title'] }}" data-part="title">{{ $title }}</div>
            @if ($hasExtra)
                <div class="ms-auto ps-4 text-sm font-normal" data-part="extra">{{ $extra }}</div>
            @endif
        </div>
    @endif
    <div class="{{ $look['body'] }}" data-part="body">
        @if ($loading)
            <x-ispa::skeleton :rows="4" :avatar="false" />
        @else
            {{ $slot }}
        @endif
    </div>
</div>
