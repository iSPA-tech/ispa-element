{{--
  What it does: Switch between panels of content that share one place on the page, with a bar of tabs on top.
  How to use it: props modelValue, size, type, query; slots default (`<x-ispa::tab-panel>`s). `model-value` is the key of the chosen
  panel. With `query="tab"` the chosen panel is read from the `?tab=` param of the request and each tab links to the same page with its
  own key in that param (other params kept), so the tabs switch with no JavaScript; without `query` a tab links to `#panel-id`.
  Every panel is in the page and the others keep `hidden`. Alpine (`ispaTabs`) takes over the switching, dispatches `change` with the
  key, and the value binds with `x-model` on the tag. Give the bar a name with `aria-label` or `aria-labelledby` on the tag.
  Footprint: fluid, height bar 12px above and below the label (16px large, 8px xs), 32px between tabs, 1px bar line, 2px ink under the chosen tab, 16px under the bar.
  Vue twin: i-tabs.
--}}
@props([
    'modelValue' => null,
    'size' => 'base',
    'type' => 'line',
    'query' => null,
])
@php
    // The panels are already rendered into the slot as markers; read them back in order.
    $panels = \IspaTech\Element\Blade\Panels::read('tab', (string) $slot);
    $uid = \IspaTech\Element\Blade\Support::id('tabs');

    // The chosen key: the request's query param, then the prop; an unknown key falls back to the first enabled tab.
    $wanted = $query ? request()->query($query) : null;
    $wanted = is_scalar($wanted) && $wanted !== '' ? (string) $wanted : (is_scalar($modelValue) && $modelValue !== '' ? (string) $modelValue : null);
    $keys = array_column($panels, 'key');
    $active = $wanted !== null ? array_search($wanted, $keys, true) : false;
    if ($active === false) {
        $active = array_search(false, array_column($panels, 'disabled'), true);
    }
    $active = $active === false ? -1 : $active;

    // Literal class names so the Tailwind scanner finds them. ant-design's tab is 12px above and below the label
    // (16px large, 8px small) with 32px between tabs.
    $sizes = ['xs' => 'py-2 text-sm', 'base' => 'py-3 text-sm', 'lg' => 'py-4 text-base'];
    $card = $type === 'card';
    $tab = 'relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap no-underline transition-colors duration-fast ease-standard motion-reduce:transition-none';
    // While the expressive indicator slides (Alpine sets data-sliding on the bar), it draws the line instead of the tab.
    $line = 'border-0 bg-transparent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent text-ink hover:text-primary-ink aria-selected:text-primary-ink aria-selected:after:bg-primary group-data-sliding/tabbar:aria-selected:after:bg-transparent '.($sizes[$size] ?? $sizes['base']);
    // Expressive layer: the line under the chosen tab, hidden until Alpine finds data-motion="expressive" (i-tabs' indicator).
    $indicator = 'pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left translate-x-(--x) scale-x-(--sx) bg-primary duration-base ease-selection data-ready:transition-[translate,scale] motion-reduce:transition-none';
    $boxed = 'rounded-t-lg border border-border bg-surface-sunken px-4 py-2 text-sm text-ink hover:text-primary-ink aria-selected:border-b-surface aria-selected:bg-surface aria-selected:text-primary-ink';
    $off = 'cursor-not-allowed text-ink-faint hover:text-ink-faint';

    $base = $query ? request()->url() : '';
    $config = \Illuminate\Support\Js::from(['value' => $active >= 0 ? $keys[$active] : null, 'keys' => $keys]);
@endphp
<div {{ $attributes->except(['aria-label', 'aria-labelledby'])->class('i-tabs')->merge(['x-data' => "ispaTabs({$config})", 'x-modelable' => 'value']) }}>
    {{-- `relative` is always on: the bar is the frame the sliding indicator is measured against. --}}
    <div {{ $attributes->only(['aria-label', 'aria-labelledby'])->class(['group/tabbar relative mb-4 flex overflow-x-auto border-b border-border', $card ? 'gap-0.5' : 'gap-8'])->merge(['role' => 'tablist', 'aria-orientation' => 'horizontal']) }} data-part="tablist">
        {{-- No tabindex here: before Alpine starts every tab is a link in the tab order; Alpine makes the bar one tab stop. --}}
        @foreach ($panels as $index => $panel)
            <a
                role="tab"
                id="{{ $uid }}-{{ $index }}-tab"
                @class([$tab, $card ? $boxed : $line, $off => $panel['disabled']])
                aria-selected="{{ $index === $active ? 'true' : 'false' }}"
                aria-controls="{{ $uid }}-{{ $index }}-panel"
                @if ($panel['disabled']) aria-disabled="true" @else href="{{ $base.($query ? \IspaTech\Element\Blade\Panels::query([$query => $panel['key']]) : '') }}#{{ $uid }}-{{ $index }}-panel" @endif
                data-key="{{ $panel['key'] }}"
                data-part="tab"
            >{!! $panel['tab'] !!}</a>
        @endforeach
        @unless ($card)<span class="{{ $indicator }}" aria-hidden="true" hidden data-part="indicator"></span>@endunless
    </div>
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
