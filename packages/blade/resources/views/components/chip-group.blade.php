{{--
  What it does: A set of pills to pick one value or several, such as a category filter, made of native radios or checkboxes so a plain form works without script.
  How to use it: props modelValue (or its short form value), options, multiple, name, label, hideLabel, size, wrap, autoSubmit; slots none. `options` is a list of ['value' => ..., 'label' => ..., 'count' => ..., 'disabled' => ...]. In `multiple` mode `value` is a list and the inputs post as `name[]`; otherwise radios post one value. A GET form works with script off. Refills from `old()` after a failed request; the hidden `_ispa_fields[]` input that goes with a `name` tells an emptied group from a group of another form (a GET `x-ispa::form` leaves it out). `autoSubmit` submits the closest form on a change (needs Alpine); a page reads a change with `x-on:change` on the group.
  Footprint: fluid, height one row of 44px chips (36px at sm, with a 44px hit area); more rows when wrap is on.
  Vue twin: i-chip-group.
--}}
@props([
    'modelValue' => null,
    'value' => null,
    'options' => [],
    'multiple' => false,
    'name' => '',
    'label' => '',
    'hideLabel' => false,
    'size' => 'base',
    'wrap' => true,
    'autoSubmit' => false,
])
@php
    use IspaTech\Element\Blade\Choices;
    use IspaTech\Element\Blade\Support;

    $items = array_values(array_map(fn ($option) => [
        'value' => data_get($option, 'value'),
        'label' => (string) data_get($option, 'label', data_get($option, 'value')),
        'count' => data_get($option, 'count'),
        'disabled' => (bool) data_get($option, 'disabled', false),
    ], is_iterable($options) ? [...$options] : []));
    $current = $modelValue ?? $value;
    $selected = is_array($current) ? $current : ($current === null ? [] : [$current]);
    // After a failed request the last input decides, when this group was in it.
    $selected = Choices::posted($name) ?? $selected;
    $describedby = collect([$attributes->get('aria-describedby'), Support::field($name === '' ? null : $name)['describedby']])->filter()->implode(' ') ?: null;
    $selected = array_map('strval', $selected);
    // Radios need a shared name to act as one group, so one is made up when the page gives none.
    $radioName = $name !== '' ? $name : 'i-chip-'.substr(md5(json_encode($items).$label), 0, 8);
    $inputName = $multiple ? ($name !== '' ? $name.'[]' : null) : $radioName;
    $face = 'inline-flex items-center gap-1.5 rounded-full bg-surface text-sm text-ink inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard peer-checked:bg-primary peer-checked:text-on-primary peer-checked:inset-ring-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-enabled:hover:inset-ring-primary peer-disabled:opacity-60 motion-reduce:transition-none';
    $faceSize = $size === 'sm' ? 'min-h-9 px-3' : 'min-h-11 px-4';
@endphp
<fieldset {{ $attributes->except('aria-describedby')->class('i-chip-group m-0 min-w-0 border-0 p-0')->merge(['data-size' => $size, 'data-wrap' => $wrap ? 'true' : 'false', 'aria-describedby' => $describedby]) }} @if ($autoSubmit) x-data {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:change' => '$event.target.closest(\'form\')?.requestSubmit()']) }} @endif>
    <legend class="mb-2 p-0 text-sm font-medium text-ink{{ $hideLabel ? ' sr-only' : '' }}" data-part="legend">{{ $label }}</legend>
    <div class="flex {{ $size === 'sm' ? 'gap-x-2' : 'gap-2' }} {{ $wrap ? 'flex-wrap' : 'snap-x snap-proximity flex-nowrap overflow-x-auto py-1' }}" data-part="list">
@foreach ($items as $item)
        <label class="group/chip relative inline-flex shrink-0 snap-start cursor-pointer has-disabled:cursor-not-allowed{{ $size === 'sm' ? ' py-1' : '' }}" data-part="chip">
            <input class="peer sr-only" type="{{ $multiple ? 'checkbox' : 'radio' }}"@if ($inputName !== null) name="{{ $inputName }}"@endif value="{{ $item['value'] }}"@if (in_array((string) $item['value'], $selected, true)) checked @endif @disabled($item['disabled'])>
            <span class="{{ $face }} {{ $faceSize }}" data-part="face">
                <svg class="hidden size-4 shrink-0 group-has-checked/chip:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
                <span data-part="label">{{ $item['label'] }}</span>
@if ($item['count'] !== null)
                <span class="text-xs tabular-nums text-ink-muted group-has-checked/chip:text-on-primary" data-part="count">({{ $item['count'] }})</span>
@endif
            </span>
        </label>
@endforeach
    </div>
    {{ Choices::marker($name) }}
</fieldset>
