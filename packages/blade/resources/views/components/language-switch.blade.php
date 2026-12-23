{{--
  What it does: The languages of a site as links, each in its own name, in a row or behind one button.
  How to use it: props items, look, label; slots none; events none. The `list` look needs no JavaScript; the `menu` look is a `dropdown` (Alpine `ispaDropdown`) that holds a `menu` (Alpine `ispaMenu`).
  Footprint: fluid, height one row of 32px; the menu panel floats and adds nothing to the page height.
  Vue twin: i-language-switch.
--}}
@props([
    'items' => [],
    'look' => 'list',
    'label' => '',
])
@php
    $entries = collect(\IspaTech\Element\Blade\Support::rows($items))
        ->map(fn ($item) => ['href' => \IspaTech\Element\Blade\Support::safeHref($item['href'] ?? null) ?? '#'] + $item)
        ->filter(fn ($item) => filled($item['code'] ?? null) && filled($item['label'] ?? null))
        ->values();
    $menu = $look === 'menu';
    $name = $label !== '' ? (string) $label : __('ispa-element::element.language_switch.label');
    $current = $entries->first(fn ($item) => filter_var($item['current'] ?? false, FILTER_VALIDATE_BOOLEAN));
    // The name holds the visible code, so voice control and the accessibility check find it.
    $buttonName = $current ? mb_strtoupper($current['code']).', '.$name.': '.$current['label'] : $name;
    $linkClass = 'inline-flex min-h-8 items-center rounded-md px-2 text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    $itemClass = 'flex min-h-8 items-center gap-2 rounded px-3 py-[5px] text-sm leading-[22px] text-ink hover:bg-surface-hover focus:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus aria-[current=true]:bg-primary-soft aria-[current=true]:font-semibold aria-[current=true]:text-primary-ink';
@endphp
<nav {{ $attributes->class('i-language-switch') }} aria-label="{{ $name }}" data-look="{{ $menu ? 'menu' : 'list' }}">
@if (! $menu)
    <ul class="flex flex-wrap items-center text-sm">
@foreach ($entries as $item)
@php $isCurrent = filter_var($item['current'] ?? false, FILTER_VALIDATE_BOOLEAN); @endphp
        <li class="flex items-center not-first:before:mx-1 not-first:before:h-4 not-first:before:w-px not-first:before:bg-border-strong">
@if ($isCurrent)
            <span class="inline-flex min-h-8 items-center px-2 font-bold text-ink" aria-current="true" lang="{{ $item['code'] }}">{{ $item['label'] }}</span>
@else
            <a href="{{ $item['href'] }}" hreflang="{{ $item['code'] }}" lang="{{ $item['code'] }}" class="{{ $linkClass }}">{{ $item['label'] }}</a>
@endif
        </li>
@endforeach
    </ul>
@else
    <x-ispa::dropdown :trigger="['click']" placement="bottomRight">
        <button type="button" class="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-surface px-2.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" data-part="trigger" aria-label="{{ $buttonName }}">
            <svg class="size-4 shrink-0 text-ink-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z" clip-rule="evenodd" /></svg>
            <span aria-hidden="true">{{ $current ? mb_strtoupper($current['code']) : '' }}</span>
            <svg class="size-4 shrink-0 text-ink-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
        </button>
        <x-slot:overlay>
            <ul role="menu" aria-orientation="vertical" class="m-0 list-none text-sm text-ink outline-none" x-data="ispaMenu({ selectable: false })">
@foreach ($entries as $item)
@php $isCurrent = filter_var($item['current'] ?? false, FILTER_VALIDATE_BOOLEAN); @endphp
                <li role="none">
@if ($isCurrent)
                    <span role="menuitem" tabindex="-1" data-key="{{ $item['code'] }}" aria-current="true" lang="{{ $item['code'] }}" class="{{ $itemClass }}">{{ $item['label'] }}</span>
@else
                    <a role="menuitem" tabindex="-1" data-key="{{ $item['code'] }}" href="{{ $item['href'] }}" hreflang="{{ $item['code'] }}" lang="{{ $item['code'] }}" class="{{ $itemClass }}">{{ $item['label'] }}</a>
@endif
                </li>
@endforeach
            </ul>
        </x-slot:overlay>
    </x-ispa::dropdown>
@endif
</nav>
