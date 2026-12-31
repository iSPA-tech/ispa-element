{{--
  What it does: Box to tick, on its own for a yes or no, or inside a checkbox group for one of several values.
  How to use it: props modelValue, value, disabled, indeterminate, name; slots default.
  A native checkbox: it posts `value` (or "on") under `name` only when ticked, and refills from `old()`. In a
  `checkbox-group` it reads the group's `name`, `disabled` and `modelValue` (the list of ticked values) and posts as
  `name[]`, and its `look` (`chip` draws a pill). `class` and `style` go to the label; every other attribute goes to the input. `indeterminate` shows a
  bar and `aria-checked="mixed"`: a page that changes it binds `x-bind:aria-checked` itself.
  With a `name`, an `x-ispa::form` that posts sends a hidden `_ispa_fields[]` input for it (one for a whole group): after a
  failed request it tells an unticked box from a box of another form, which keeps its given value.
  Vue twin: i-checkbox.
--}}
@aware(['name' => '', 'disabled' => false, 'modelValue' => null, 'look' => 'default'])
@props([
    'modelValue' => false,
    'value' => null,
    'disabled' => false,
    'indeterminate' => false,
    'name' => '',
    'look' => 'default',
    // Set by the group for the boxes it draws: the group renders the marker for all of them.
    'marker' => true,
])
@php
    use IspaTech\Element\Blade\Choices;
    use IspaTech\Element\Blade\Support;

    // Booleans post as the words the Vue checkbox writes into its value attribute.
    $str = fn ($v) => is_bool($v) ? ($v ? 'true' : 'false') : (string) $v;
    // Inside a group `modelValue` is the list of ticked values and the boxes post a list.
    $inSlot = $value !== null && Choices::inCheckboxGroup($__env);
    $inGroup = is_array($modelValue) || $inSlot;
    $inputName = $name === '' ? null : ($inGroup && ! str_ends_with($name, '[]') ? $name.'[]' : $name);
    $mine = $str($value ?? 'on');
    $checked = is_array($modelValue) ? in_array($mine, array_map($str, $modelValue), true) : (bool) $modelValue;
    $field = Support::field($inputName);
    // After a failed request the last input decides, when this box was in it.
    $posted = Choices::posted($inputName);
    if ($posted !== null) {
        $checked = in_array($mine, $posted, true);
    }
    $fieldMarker = $marker && ! $inSlot ? Choices::marker($inputName, (bool) $disabled) : '';
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $mixed = $indeterminate || $attributes->get('aria-checked') === 'mixed';
    // A page that binds `aria-checked` itself keeps the bar in step with its own state; otherwise Alpine drops it on the first change.
    $managed = $attributes->has('x-bind:aria-checked') || $attributes->has(':aria-checked');
@endphp
@if ($look === 'chip' && $inGroup)
{{-- Chip look (from the group): a pill around a native checkbox that is hidden from the eye, not from the keyboard or a form. --}}
<label {{ $attributes->only(['class', 'style'])->class(['i-checkbox i-checkbox-chip relative inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-sm text-ink inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard has-checked:bg-primary has-checked:text-on-primary has-checked:inset-ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:cursor-not-allowed has-disabled:opacity-60 not-has-disabled:cursor-pointer not-has-disabled:hover:inset-ring-primary motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:has-disabled:border-[GrayText]']) }} data-part="chip">
    <input {{ $attributes->except(['class', 'style'])->class(['peer sr-only'])->merge(array_filter([
        'type' => 'checkbox',
        'name' => $inputName,
        'value' => $value === null ? null : $str($value),
        'checked' => $checked,
        'disabled' => $disabled,
        'aria-invalid' => $field['invalid'] ? 'true' : null,
        'aria-describedby' => $describedby,
    ], fn ($v) => $v !== null && $v !== false)) }} />
    <svg class="hidden size-4 shrink-0 peer-checked:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
    @if (isset($slot) && filled($slot))
        <span data-part="label">{{ $slot }}</span>
    @endif
    {{ $fieldMarker }}
</label>
@else
<label {{ $attributes->only(['class', 'style'])->class(['i-checkbox inline-flex items-center gap-2 text-sm text-ink', $disabled ? 'cursor-not-allowed text-ink-faint' : 'cursor-pointer']) }}>
    <span class="relative inline-flex size-4 shrink-0">
        <input {{ $attributes->except(['class', 'style'])->class(['peer size-4 cursor-[inherit] appearance-none rounded-sm bg-surface inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard checked:bg-primary-mark checked:inset-ring-primary-mark aria-[checked=mixed]:bg-primary-mark aria-[checked=mixed]:inset-ring-primary-mark enabled:hover:inset-ring-primary disabled:bg-surface-sunken disabled:checked:bg-border-strong disabled:checked:inset-ring-border-strong disabled:aria-[checked=mixed]:bg-border-strong disabled:aria-[checked=mixed]:inset-ring-border-strong motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:checked:border-[Highlight] forced-colors:checked:bg-[Highlight] forced-colors:aria-[checked=mixed]:border-[Highlight] forced-colors:aria-[checked=mixed]:bg-[Highlight] forced-colors:disabled:border-[GrayText] forced-colors:disabled:checked:border-[GrayText] forced-colors:disabled:checked:bg-[GrayText] forced-colors:disabled:aria-[checked=mixed]:border-[GrayText] forced-colors:disabled:aria-[checked=mixed]:bg-[GrayText]', Support::NATIVE_CONTROL_RESET])->merge(array_filter([
            'type' => 'checkbox',
            'name' => $inputName,
            'value' => $value === null ? null : $str($value),
            'checked' => $checked,
            'disabled' => $disabled,
            'aria-checked' => $mixed ? 'mixed' : null,
            'aria-invalid' => $field['invalid'] ? 'true' : null,
            'aria-describedby' => $describedby,
        ], fn ($v) => $v !== null && $v !== false)) }} @if ($indeterminate) x-data {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-init' => '$el.indeterminate = true']) }} @if (! $managed) {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:change' => '$el.indeterminate = false; $el.removeAttribute(\'aria-checked\')']) }} @endif @endif />
        {{-- The mark is drawn over the box: a tick when checked, a bar when indeterminate. --}}
        <svg class="pointer-events-none absolute inset-0 hidden size-4 text-on-primary forced-colors:text-[HighlightText] peer-checked:block peer-aria-[checked=mixed]:hidden" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick">
            <path class="expressive:animate-draw expressive:[stroke-dasharray:12]" d="M4 8.5l2.5 2.5L12 5.5" />
        </svg>
        <svg class="pointer-events-none absolute inset-0 hidden size-4 text-on-primary forced-colors:text-[HighlightText] peer-aria-[checked=mixed]:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" data-part="bar">
            <path d="M4.5 8h7" />
        </svg>
    </span>
    @if (isset($slot) && filled($slot))
        <span data-part="label">{{ $slot }}</span>
    @endif
    {{ $fieldMarker }}
</label>
@endif
