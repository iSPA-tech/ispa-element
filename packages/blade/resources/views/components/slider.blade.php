{{--
  What it does: Handle on a rail that chooses a number between a minimum and a maximum, by pointer or keyboard.
  How to use it: props modelValue, value, name, min, max, step, disabled; slots none.
  A native `input type="range"` (so it posts under `name` and moves with the keys with no JavaScript) drawn as the Vue
  slider: a rail, a filled part and a round handle. Alpine (`ispaSlider`) fills the rail as the value moves and shows
  the value bubble above the handle. `class` and `style` go to the root; every other attribute (`aria-label`,
  `aria-labelledby`, `data-testid`) goes to the input, except `x-model` and `x-on:` listeners: those go to the root, where
  the events (`change`, `after-change`) are dispatched. The bubble waits for Alpine, because a number that does not
  follow the handle would be wrong.
  Vue twin: i-slider.
--}}
@props([
    'modelValue' => 0,
    'value' => null,
    'name' => '',
    'min' => 0,
    'max' => 100,
    'step' => 1,
    'disabled' => false,
])
@php
    use IspaTech\Element\Blade\Support;

    $field = Support::field($name === '' ? null : $name, $value ?? $modelValue);
    // A value outside the range shows at the nearest end.
    $current = min($max, max($min, is_numeric($field['value']) ? $field['value'] + 0 : $min));
    $ratio = $max > $min ? ($current - $min) / ($max - $min) : 0;
    $position = rtrim(rtrim(number_format($ratio * 100, 4, '.', ''), '0'), '.').'%';
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $config = \IspaTech\Element\Blade\Js::from(['value' => $current, 'min' => $min + 0, 'max' => $max + 0, 'step' => $step + 0]);
    $style = trim(rtrim(trim((string) $attributes->get('style')), ';').'; --slider-pos: '.$position, '; ');
@endphp
<div {{ $attributes->only(['class'])->merge($attributes->whereStartsWith(['x-model', 'x-on:'])->getAttributes())->class('i-slider group/slider relative mx-2 flex h-4 items-center select-none')->merge(['style' => $style, 'x-data' => "ispaSlider({$config})", 'x-modelable' => 'value']) }}>
    <span class="absolute inset-x-0 h-1 rounded-full bg-border forced-colors:border forced-colors:border-[CanvasText]" data-part="rail"></span>
    <span class="absolute left-0 h-1 w-(--slider-pos) rounded-full {{ $disabled ? 'bg-border-strong forced-colors:bg-[GrayText]' : 'bg-primary-mark forced-colors:bg-[Highlight]' }}" data-part="track"></span>
    {{-- The native input lies over the rail, 8px wider on each side, so its handle is centred on the value as the Vue handle is. --}}
    <input {{ $attributes->except(['class', 'style'])->whereDoesntStartWith(['x-model', 'x-on:'])->class('absolute -left-2 m-0 h-4 w-[calc(100%+1rem)] cursor-pointer appearance-none rounded-full bg-transparent outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed [&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-primary-mark [&::-moz-range-thumb]:bg-surface [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-primary-mark [&::-webkit-slider-thumb]:bg-surface disabled:[&::-moz-range-thumb]:border-border-strong disabled:[&::-webkit-slider-thumb]:border-border-strong focus-visible:[&::-moz-range-thumb]:outline-2 focus-visible:[&::-moz-range-thumb]:outline-offset-2 focus-visible:[&::-moz-range-thumb]:outline-focus focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-focus expressive:[&::-webkit-slider-thumb]:transition-transform expressive:[&::-webkit-slider-thumb]:duration-fast expressive:group-data-dragging/slider:[&::-webkit-slider-thumb]:scale-110')->merge(array_filter([
        'type' => 'range',
        'name' => $name ?: null,
        'min' => $min,
        'max' => $max,
        'step' => $step,
        'value' => $current,
        'disabled' => $disabled,
        'aria-invalid' => $field['invalid'] ? 'true' : null,
        'aria-describedby' => $describedby,
    ], fn ($v) => $v !== null && $v !== false)) }} />
    <span
        class="pointer-events-none invisible absolute bottom-full left-(--slider-pos) mb-2 -translate-x-1/2 rounded-md bg-ink px-2 py-0.5 text-xs whitespace-nowrap text-surface tabular-nums group-hover/slider:visible group-has-focus-visible/slider:visible group-data-dragging/slider:visible {{ $disabled ? 'hidden' : '' }}"
        aria-hidden="true"
        hidden
        data-part="tooltip"
    >{{ $current }}</span>
</div>
