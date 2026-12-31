{{--
  What it does: Switch between two to five options, with an indicator that slides to the chosen one.
  How to use it: props modelValue, options, size, ariaLabel; slots none. `options` is a list of
  ['label' => ..., 'value' => ..., 'disabled' => ...]. Alpine (`ispaSegmented`) handles the keys and the
  indicator, dispatches `change` with the value, and the value binds with `x-model` on the tag.
  Vue twin: i-segmented.
--}}
@props([
    'modelValue' => null,
    'options' => [],
    'size' => 'base',
    'ariaLabel' => '',
])
@php
    // The track padding plus the option height give the footprint: 28px sm, 32px base (the default) and 36px md, as the buttons beside it.
    $sizes = [
        'sm' => ['track' => 'p-0.5', 'indicator' => 'inset-y-0.5', 'option' => 'h-6 px-2.5 text-xs'],
        'base' => ['track' => 'p-1', 'indicator' => 'inset-y-1', 'option' => 'h-6 px-3 text-sm'],
        'md' => ['track' => 'p-1', 'indicator' => 'inset-y-1', 'option' => 'h-7 px-3 text-sm'],
    ];
    $sizeClass = $sizes[$size] ?? $sizes['base'];
    $options = array_values(array_map(fn ($option) => [
        'label' => (string) data_get($option, 'label', ''),
        'value' => data_get($option, 'value'),
        'disabled' => (bool) data_get($option, 'disabled', false),
    ], is_iterable($options) ? [...$options] : []));
    $values = array_column($options, 'value');
    // Values compare as text: a value from markup or the query string is a string. Alpine keeps the option's own value.
    $text = fn ($value) => is_scalar($value) ? (string) $value : null;
    $selected = $text($modelValue) === null ? false : array_search($text($modelValue), array_map($text, $values), true);
    // One tab stop: the chosen option, or the first enabled one when nothing is chosen.
    $tabStop = $selected !== false ? $selected : array_search(false, array_column($options, 'disabled'), true);
    $config = \IspaTech\Element\Blade\Js::from(['value' => $selected === false ? null : $values[$selected], 'values' => $values]);
@endphp
<div {{ $attributes->class('i-segmented relative inline-flex max-w-full overflow-x-auto rounded-lg bg-surface-sunken inset-ring inset-ring-border '.$sizeClass['track'])->merge([
    'role' => 'radiogroup',
    'aria-label' => $ariaLabel ?: null,
    'x-data' => "ispaSegmented({$config})",
    'x-modelable' => 'value',
]) }}>
    <span
        class="pointer-events-none absolute {{ $sizeClass['indicator'] }} left-0 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) rounded-md bg-surface shadow-xs data-ready:transition-[translate,scale] duration-base ease-selection motion-reduce:transition-none"
        aria-hidden="true"
        hidden
        data-part="indicator"
    ></span>
    @foreach ($options as $index => $option)
        <button
            type="button"
            role="radio"
            class="relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md font-medium whitespace-nowrap text-ink-muted transition-colors duration-base ease-standard motion-reduce:transition-none hover:text-ink aria-checked:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:text-ink-muted forced-colors:aria-checked:forced-color-adjust-none forced-colors:aria-checked:bg-[Highlight] forced-colors:aria-checked:text-[HighlightText] forced-colors:aria-checked:outline-[CanvasText] {{ $sizeClass['option'] }}"
            aria-checked="{{ $index === $selected ? 'true' : 'false' }}"
            @if ($option['disabled']) aria-disabled="true" @endif
            tabindex="{{ $index === $tabStop ? 0 : -1 }}"
        >{{ $option['label'] }}</button>
    @endforeach
</div>
