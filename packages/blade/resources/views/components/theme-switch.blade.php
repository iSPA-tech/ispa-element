{{--
  What it does: Choose light, dark or the system theme, remembered in the browser; or one button that flips between light and dark.
  How to use it: props variant, label; slots none; events change (raised on the root by the script, the choice in `detail`). Put `<x-ispa::theme-head />` in `<head>` to apply the stored theme before the first paint.
  Footprint: fixed, height segmented: three 28px options in a 36px track, 92px wide; toggle: a 36px square.
  Vue twin: i-theme-switch.
--}}
@props([
    'variant' => 'segmented',
    'label' => '',
])
@php
    $label = $label ?: __('ispa-element::element.theme_switch.label');
    $names = ['light' => __('ispa-element::element.theme_switch.light'), 'dark' => __('ispa-element::element.theme_switch.dark'), 'system' => __('ispa-element::element.theme_switch.system')];
    // Stroke icons for a 20 by 20 box, the same paths as i-theme-switch.
    $icons = [
        'light' => 'M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1.06 1.06M14.24 14.24l1.06 1.06M4.7 15.3l1.06-1.06M14.24 5.76l1.06-1.06',
        'dark' => 'M17.25 11.5A7.25 7.25 0 118.5 2.75a5.75 5.75 0 008.75 8.75z',
        'system' => 'M3.5 3.5h13a1 1 0 011 1v8a1 1 0 01-1 1h-13a1 1 0 01-1-1v-8a1 1 0 011-1zM7 17h6M10 13.5V17',
    ];
    $svg = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="icon"';
    $radio = 'grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-muted transition-colors duration-fast ease-standard hover:text-ink aria-checked:bg-surface aria-checked:text-primary-ink aria-checked:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus motion-reduce:transition-none';
    $toggle = 'grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-surface text-ink transition-colors duration-fast ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none';
@endphp
@if ($variant === 'toggle')
    <button {{ $attributes->class(['i-theme-switch', $toggle])->merge(['type' => 'button', 'x-data' => 'ispaThemeSwitch()', 'aria-pressed' => 'false', 'aria-label' => $label.': '.$names['dark'], 'x-bind:aria-pressed' => "shown === 'dark' ? 'true' : 'false'", ...\IspaTech\Element\Blade\Support::beside($attributes, ['x-on:click' => 'toggle($el)'])->getAttributes()]) }}>
        <svg class="size-5" viewBox="0 0 20 20" {!! $svg !!} x-show="shown === 'light'"><path d="{{ $icons['light'] }}" /></svg>
        <svg class="size-5" viewBox="0 0 20 20" {!! $svg !!} x-show="shown === 'dark'" style="display: none"><path d="{{ $icons['dark'] }}" /></svg>
    </button>
@else
    <div {{ $attributes->class('i-theme-switch inline-flex h-9 items-center rounded-full bg-surface-sunken p-1 inset-ring inset-ring-border')->merge(['role' => 'radiogroup', 'aria-label' => $label, 'x-data' => 'ispaThemeSwitch()']) }}>
        @foreach (array_keys($names) as $index => $value)
            <button
                type="button"
                role="radio"
                class="{{ $radio }}"
                aria-checked="{{ $value === 'system' ? 'true' : 'false' }}"
                aria-label="{{ $names[$value] }}"
                title="{{ $names[$value] }}"
                tabindex="{{ $value === 'system' ? 0 : -1 }}"
                data-part="option"
                x-bind:aria-checked="choice === '{{ $value }}' ? 'true' : 'false'"
                x-bind:tabindex="choice === '{{ $value }}' ? 0 : -1"
                x-on:click="choose('{{ $value }}', $el)"
                x-on:keydown="key($event, {{ $index }})"
            ><svg class="size-4" viewBox="0 0 20 20" {!! $svg !!}><path d="{{ $icons[$value] }}" /></svg></button>
        @endforeach
    </div>
@endif
