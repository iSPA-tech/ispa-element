{{--
  What it does: Stack of panels whose headers open and close their content.
  How to use it: props modelValue, accordion, bordered, ghost, size; slots default (`<x-ispa::collapse-panel>`s). `model-value` is the key
  of the open panel, or a list of keys; with `accordion` at most one panel is open. Each panel is a native `<details>`, so it opens and
  closes with no JavaScript; accordion mode adds a shared `name` (the browser closes the others) and Alpine (`ispaCollapse`), which does
  the same where the browser does not and dispatches `change` with the open key (the list of keys without `accordion`).
  Footprint: fluid, height header padding 12px 16px (8px 12px xs, 16px 24px lg); content padding 16px (12px xs, 24px lg); 8px radius; arrow 12px, turns 90 degrees.
  Vue twin: i-collapse.
--}}
@props([
    'modelValue' => null,
    'accordion' => false,
    'bordered' => true,
    'ghost' => false,
    'size' => 'base',
])
@php
    // The panels are already rendered into the slot as markers; read them back in order.
    $panels = \IspaTech\Element\Blade\Panels::read('collapse', (string) $slot);

    // Literal class names so the Tailwind scanner finds them. ant-design: the header is 12px by 16px, the content 16px.
    // The content padding is one class for the framed look, and a side class with its own top and bottom otherwise:
    // two padding utilities for one side do not resolve by the order they are written.
    $sizes = [
        'xs' => ['header' => 'px-3 py-2', 'content' => 'p-3', 'sides' => 'px-3', 'bottom' => 'pb-3'],
        'base' => ['header' => 'px-4 py-3', 'content' => 'p-4', 'sides' => 'px-4', 'bottom' => 'pb-4'],
        'lg' => ['header' => 'px-6 py-4', 'content' => 'p-6', 'sides' => 'px-6', 'bottom' => 'pb-6'],
    ];
    $look = $sizes[$size] ?? $sizes['base'];
    $framed = $bordered && ! $ghost;
    // antd: a ghost panel has 12px above and below its content, a borderless one 4px above and the usual below.
    $contentClass = $framed ? $look['content'] : ($ghost ? $look['sides'].' py-3' : $look['sides'].' pt-1 '.$look['bottom']);

    $open = \IspaTech\Element\Blade\Panels::keys($modelValue);
    if ($accordion) {
        $open = array_slice($open, 0, 1);
    }
    // Without JS the browser still closes the others, through the shared `name` of the `<details>`.
    $group = $accordion ? \IspaTech\Element\Blade\Support::id('collapse') : null;
    $config = \Illuminate\Support\Js::from(['accordion' => (bool) $accordion]);
@endphp
<div {{ $attributes->class([
    'i-collapse overflow-hidden rounded-lg text-ink',
    $ghost ? 'bg-transparent' : 'bg-surface-sunken',
    'border border-border' => $framed,
])->merge(["x-data" => "ispaCollapse({$config})"]) }}>
    @foreach ($panels as $panel)
        <details
            @class(['group', 'border-b border-border last:border-b-0' => ! $ghost])
            @if ($group) name="{{ $group }}" @endif
            @if (in_array($panel['key'], $open, true)) open @endif
            data-part="panel"
            data-key="{{ $panel['key'] }}"
        >
            <summary @class([
                'flex cursor-pointer list-none items-center text-sm text-ink -outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden',
                $look['header'],
                'bg-transparent' => $ghost,
                'bg-surface-sunken' => ! $ghost,
            ]) data-part="header">
                <svg class="me-3 size-3 shrink-0 transition-transform duration-fast ease-standard group-open:rotate-90 motion-reduce:transition-none expressive:duration-base expressive:ease-spring" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="arrow"><path d="M8 4l6 6-6 6" /></svg>
                <span class="min-w-0 flex-1" data-part="header-text">{!! $panel['header'] !!}</span>
                @if ($panel['extra'] !== null)
                    <div class="ms-auto ps-4 text-sm" data-part="extra">{!! $panel['extra'] !!}</div>
                @endif
            </summary>
            <div @class([
                $framed ? 'border-t border-border bg-surface' : 'bg-transparent',
                'expressive:animate-fade-in expressive:[animation-duration:160ms]',
            ]) data-part="content-wrap">
                <div class="{{ $contentClass }}" data-part="content">{!! $panel['content'] !!}</div>
            </div>
        </details>
    @endforeach
</div>
