{{--
  What it does: Switch between panels of content that share one place on the page, with a bar of tabs on top.
  How to use it: props modelValue, size, type, query, autoplay, interval; slots default (`<x-ispa::tab-panel>`s). `model-value` is the key of the chosen
  panel. With `query="tab"` the chosen panel is read from the `?tab=` param of the request and each tab links to the same page with its
  own key in that param (other params kept), so the tabs switch with no JavaScript; without `query` a tab links to `#panel-id`.
  Every panel is in the page and the others keep `hidden`. Alpine (`ispaTabs`) takes over the switching, dispatches `change` with the
  key, and the value binds with `x-model` on the tag. Give the bar a name with `aria-label` or `aria-labelledby` on the tag.
  With `autoplay` (off by default) Alpine chooses the next tab every `interval` ms (default 6000): it shows a pause button after the bar and a timer
  under the chosen tab, stops for good on a click or key press on the bar, waits while the pointer or the focus is in a panel, and never
  runs under reduced motion (the button and timers stay hidden). Without JavaScript nothing moves and nothing extra shows.
  Footprint: fluid, height bar 12px above and below the label (16px large, 8px xs), 32px between tabs, 1px bar line, 2px ink under the chosen tab, 16px under the bar.
  Vue twin: i-tabs.
--}}
@props([
    'modelValue' => null,
    'size' => 'base',
    'type' => 'line',
    'query' => null,
    'autoplay' => false,
    'interval' => 6000,
])
@php
    // The panels are already rendered into the slot as markers; read them back in order.
    $panels = \IspaTech\Element\Blade\Panels::read('tab', (string) $slot);
    $uid = \IspaTech\Element\Blade\Support::id('tabs');

    // The chosen key: the request's query param (never a disabled tab), then the prop; an unknown key falls back to the first enabled tab.
    $keys = array_column($panels, 'key');
    $find = fn ($key) => is_scalar($key) && $key !== '' ? array_search((string) $key, $keys, true) : false;
    $active = $find($query ? request()->query($query) : null);
    if ($active === false || $panels[$active]['disabled']) {
        $active = $find($modelValue);
    }
    if ($active === false) {
        $active = array_search(false, array_column($panels, 'disabled'), true);
    }
    $active = $active === false ? -1 : $active;

    // Literal class names so the Tailwind scanner finds them. A tab is 12px above and below the label
    // (16px large, 8px small) with 32px between tabs.
    $sizes = ['xs' => 'py-2 text-sm', 'base' => 'py-3 text-sm', 'lg' => 'py-4 text-base'];
    $card = $type === 'card';
    $tab = 'relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap no-underline transition-colors duration-fast ease-standard motion-reduce:transition-none';
    // While the expressive indicator slides (Alpine sets data-sliding on the bar), it draws the line instead of the tab.
    $line = 'border-0 bg-transparent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent text-ink hover:text-primary-ink aria-selected:text-primary-ink aria-selected:after:bg-primary-mark forced-colors:aria-selected:after:bg-[Highlight] group-data-sliding/tabbar:aria-selected:after:bg-transparent '.($sizes[$size] ?? $sizes['base']);
    // Expressive layer: the line under the chosen tab, hidden until Alpine finds data-motion="expressive" (i-tabs' indicator).
    $indicator = 'pointer-events-none absolute bottom-0 left-0 h-0.5 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) bg-primary-mark duration-base ease-selection data-ready:transition-[translate,scale] motion-reduce:transition-none forced-colors:bg-[Highlight]';
    $boxed = 'rounded-t-lg border border-border bg-surface-sunken px-4 py-2 text-sm text-ink hover:text-primary-ink aria-selected:border-b-surface aria-selected:bg-surface aria-selected:text-primary-ink forced-colors:aria-selected:forced-color-adjust-none forced-colors:aria-selected:border-[Highlight] forced-colors:aria-selected:bg-[Highlight] forced-colors:aria-selected:text-[HighlightText] forced-colors:aria-selected:focus-visible:outline-[HighlightText]';
    $off = 'cursor-not-allowed text-ink-faint hover:text-ink-faint forced-colors:text-[GrayText]';

    $base = $query ? request()->url() : '';
    // With `query` a tab link loads the page again and the panel ids are new then, so it points at the root, whose id stays the same.
    $anchor = $query ? ($attributes->get('id') ?: 'ispa-tabs-'.\Illuminate\Support\Str::slug($query)) : null;
    $config = \IspaTech\Element\Blade\Js::from(['value' => $active >= 0 ? $keys[$active] : null, 'keys' => $keys] + ($autoplay ? ['autoplay' => true, 'interval' => max(500, (int) $interval)] : []));
    $timer = 'pointer-events-none absolute bottom-0 left-0 h-0.5 w-full origin-left animate-tab-timer bg-primary-ink';
    $pause = 'grid size-8 shrink-0 place-items-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
@endphp
<div {{ $attributes->except(['aria-label', 'aria-labelledby'])->class('i-tabs')->merge(['x-data' => "ispaTabs({$config})", 'x-modelable' => 'value'] + ($anchor ? ['id' => $anchor] : [])) }}>
    {{-- With autoplay the bar line moves to a row that also holds the pause button, which is not a tab and so stays out of the tablist. --}}
    @if ($autoplay)<div class="mb-4 flex items-center gap-2 border-b border-border">@endif
    {{-- `relative` is always on: the bar is the frame the sliding indicator is measured against. --}}
    <div {{ $attributes->only(['aria-label', 'aria-labelledby'])->class(['group/tabbar relative flex overflow-x-auto', $autoplay ? 'min-w-0 flex-1' : 'mb-4 border-b border-border', $card ? 'gap-0.5' : 'gap-8'])->merge(['role' => 'tablist', 'aria-orientation' => 'horizontal']) }} data-part="tablist">
        {{-- No tabindex here: before Alpine starts every tab is a link in the tab order; Alpine makes the bar one tab stop. --}}
        @foreach ($panels as $index => $panel)
            <a
                role="tab"
                id="{{ $uid }}-{{ $index }}-tab"
                @class([$tab, $card ? $boxed : $line, $off => $panel['disabled']])
                aria-selected="{{ $index === $active ? 'true' : 'false' }}"
                aria-controls="{{ $uid }}-{{ $index }}-panel"
                @if ($panel['disabled']) aria-disabled="true" @else href="{{ $base.($query ? \IspaTech\Element\Blade\Panels::query([$query => $panel['key']]) : '') }}#{{ $anchor ?? $uid.'-'.$index.'-panel' }}" @endif
                data-key="{{ $panel['key'] }}"
                data-part="tab"
            >{!! $panel['tab'] !!}@if ($autoplay)<span class="{{ $timer }}" aria-hidden="true" hidden data-part="timer"></span>@endif</a>
        @endforeach
        @unless ($card)<span class="{{ $indicator }}" aria-hidden="true" hidden data-part="indicator"></span>@endunless
    </div>
    @if ($autoplay)
        <button type="button" class="{{ $pause }}" aria-pressed="false" aria-label="{{ __('ispa-element::element.tabs.pause') }}" data-pause-label="{{ __('ispa-element::element.tabs.pause') }}" data-play-label="{{ __('ispa-element::element.tabs.play') }}" hidden data-part="autoplay"><svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path data-icon="play" style="display: none" d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /><path data-icon="pause" d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg></button>
        </div>
    @endif
    @foreach ($panels as $index => $panel)
        <div
            role="tabpanel"
            id="{{ $uid }}-{{ $index }}-panel"
            aria-labelledby="{{ $uid }}-{{ $index }}-tab"
            tabindex="{{ $index === $active ? 0 : -1 }}"
            @if ($index !== $active) hidden @endif
            data-part="panel"
        >{!! $panel['content'] !!}</div>
    @endforeach
</div>
