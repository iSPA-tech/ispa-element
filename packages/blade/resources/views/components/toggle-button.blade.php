{{--
  What it does: A button that stays pressed or not, such as a like or a save, with an icon that fills when pressed, an optional count and a loading state for a save in flight.
  How to use it: props pressed, label, icon, count, loading, size; events ispa-toggle-button-change (detail { pressed }, raised on the button). The page owns the save and the count: it sends ispa-toggle-button-set to the button with { pressed?, count?, loading? } to confirm or revert.
  Footprint: fluid, the height of the chosen button size; the count has room for three digits.
  Vue twin: i-toggle-button.
--}}
@props([
    'pressed' => false,
    'label' => '',
    'icon' => 'heart',
    'count' => null,
    'loading' => false,
    'size' => 'sm',
])
@php
    $paths = [
        'heart' => 'M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.9 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.4 4.2 6.7-1.7 4.7-9.2 9.3-9.2 9.3z',
        'bookmark' => 'M6 3.75h12a.75.75 0 01.75.75v16.5L12 16.5 5.25 21V4.5A.75.75 0 016 3.75z',
        'star' => 'M12 3.5l2.7 5.5 6 .9-4.35 4.2 1 6-5.35-2.85L6.65 20.1l1-6L3.3 9.9l6-.9L12 3.5z',
    ];
    $isPressed = filter_var($pressed, FILTER_VALIDATE_BOOLEAN);
    $isLoading = filter_var($loading, FILTER_VALIDATE_BOOLEAN);
    $shape = is_string($icon) && isset($paths[$icon]) ? $icon : 'heart';
    $number = is_numeric($count) ? (int) $count : null;
    $config = \IspaTech\Element\Blade\Js::from(['pressed' => $isPressed, 'count' => $number, 'loading' => $isLoading]);
    $dots = ['[--dx:0px] [--dy:-10px]', '[--dx:8.7px] [--dy:-5px]', '[--dx:8.7px] [--dy:5px]', '[--dx:0px] [--dy:10px]', '[--dx:-8.7px] [--dy:5px]', '[--dx:-8.7px] [--dy:-5px]'];
    $tone = $shape === 'heart' ? 'aria-pressed:text-danger-ink' : 'aria-pressed:text-primary-ink';
    // The listener of the page comes first, as it does under a name of its own.
    $all = new \Illuminate\View\ComponentAttributeBag([...$attributes->class(['i-toggle-button group', $tone, 'cursor-progress opacity-70' => $isLoading])->getAttributes(), ...\IspaTech\Element\Blade\Support::beside($attributes, ['x-on:click' => 'toggle()'])->getAttributes()]);
@endphp
<x-ispa::button :attributes="$all" :size="$size" aria-pressed="{{ $isPressed ? 'true' : 'false' }}" :aria-busy="$isLoading ? 'true' : null" data-burst="false" x-data="ispaToggleButton({{ $config }})" x-bind:aria-pressed="pressed ? 'true' : 'false'" x-bind:aria-busy="loading ? 'true' : null" x-bind:data-burst="burst ? 'true' : 'false'" x-bind:class="{ 'cursor-progress opacity-70': loading }">
    <x-slot:icon>
        <span class="relative grid size-4 place-items-center" aria-hidden="true" data-part="icon">
            <svg class="size-4 fill-transparent group-aria-pressed:fill-current expressive:motion-safe:group-data-[burst=true]:animate-toggle-pop" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="{{ $paths[$shape] }}" /></svg>
@foreach ($dots as $dot)
            <span class="pointer-events-none absolute top-1/2 left-1/2 -mt-0.5 -ml-0.5 size-1 rounded-full bg-current opacity-0 expressive:motion-safe:group-data-[burst=true]:animate-toggle-burst {{ $dot }}" data-part="burst"></span>
@endforeach
        </span>
    </x-slot:icon>
    <span data-part="label">{{ $label }}</span>
@if ($number !== null)
    <span class="min-w-[3ch] text-start tabular-nums" data-part="count" x-text="count">{{ $number }}</span>
@endif
</x-ispa::button>
