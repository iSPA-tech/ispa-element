{{--
  What it does: One choice of a radio group, drawn as a dot with a label.
  How to use it: props value, disabled, checked, name, modelValue; slots default.
  A native radio: it posts `value` under `name` when chosen, and refills from `old()`. In a `radio-group` it reads the
  group's `name`, `disabled` and `modelValue` (the chosen value); give the group a `name` when its radios are in the
  slot, so the arrow keys move between them. `class` and `style` go to the label; every other attribute goes to the input.
  Vue twin: i-radio.
--}}
@aware(['name' => '', 'disabled' => false, 'modelValue' => null])
@props([
    'value' => null,
    'disabled' => false,
    'checked' => false,
    'name' => '',
    'modelValue' => null,
])
@php
    use IspaTech\Element\Blade\Support;

    $str = fn ($v) => is_bool($v) ? ($v ? 'true' : 'false') : (string) $v;
    $inGroup = $name !== '';
    $isChecked = $modelValue !== null && $value !== null ? $str($modelValue) === $str($value) : (bool) $checked;
    // After a failed request the last input decides, when it holds this name.
    if ($name !== '' && $value !== null && request()->hasSession()) {
        $missing = new \stdClass;
        $old = Support::old(Support::dotName($name), $missing);
        if ($old !== $missing && ! is_array($old)) {
            $isChecked = $str($old) === $str($value);
        }
    }
@endphp
<label {{ $attributes->only(['class', 'style'])->class(['i-radio inline-flex items-center gap-2 text-sm text-ink', $disabled ? 'cursor-not-allowed text-ink-faint' : 'cursor-pointer', $inGroup ? 'me-4 last:me-0' : '']) }}>
    {{-- The dot is an inset ring that grows: 1px of border when off, 5px of the primary colour around a white centre when on. --}}
    <input {{ $attributes->except(['class', 'style'])->class(['size-4 shrink-0 cursor-[inherit] appearance-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus rounded-full bg-surface inset-ring inset-ring-border-strong transition-[box-shadow] duration-fast ease-standard checked:inset-ring-[5px] checked:inset-ring-primary-mark enabled:hover:inset-ring-primary disabled:bg-surface-sunken disabled:checked:inset-ring-border-strong expressive:ease-spring expressive:duration-base motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:checked:border-[5px] forced-colors:checked:border-[Highlight] forced-colors:disabled:border-[GrayText] forced-colors:disabled:checked:border-[GrayText]', Support::NATIVE_CONTROL_RESET])->merge(array_filter([
        'type' => 'radio',
        'name' => $name ?: null,
        'value' => $value === null ? null : $str($value),
        'checked' => $isChecked,
        'disabled' => $disabled,
        'data-radio-value' => $inGroup ? '' : null,
    ], fn ($v) => $v !== null && $v !== false)) }} />
    @if (isset($slot) && filled($slot))
        <span data-part="label">{{ $slot }}</span>
    @endif
</label>
