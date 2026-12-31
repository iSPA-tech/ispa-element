{{--
  What it does: Number field with limits, a step and fixed decimals, with up and down buttons and arrow keys.
  How to use it: props modelValue, name, value, min, max, step, precision, size, placeholder, disabled, readonly, controls, keyboard, look, addonBefore, addonAfter, status; slots addonBefore, addonAfter.
  A text field with `inputmode="decimal"` (not `type="number"`, so a typed format survives), as the Vue twin is.
  It posts its text under `name` with no JavaScript, refills from `old()` and shows the error state of its name.
  Alpine (`ispaInputNumber`) adds the steppers, the arrow keys and the clamping on leaving the field; the steppers
  wait for Alpine. `class`, `style`, `x-model` and `x-on:` listeners go to the root, where the events (`change`, `step`) are
  dispatched; every other attribute goes to the input.
  `look="stepper"` shows a minus button, the field and a plus button in one row; the buttons stay invisible (they keep
  their room) until Alpine removes `data-pending`.
  Not supported: `formatter` and `parser`, which are functions; see the report.
  Vue twin: i-input-number.
--}}
@props([
    'modelValue' => null,
    'name' => '',
    'value' => null,
    'min' => -INF,
    'max' => INF,
    'step' => 1,
    'precision' => null,
    'size' => 'base',
    'placeholder' => '',
    'disabled' => false,
    'readonly' => false,
    'controls' => true,
    'keyboard' => true,
    'look' => 'default',
    'addonBefore' => '',
    'addonAfter' => '',
    'status' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $s = Support::controlSize($size);
    $field = Support::field($name, $modelValue ?? $value);
    $raw = $field['value'];
    $number = is_numeric($raw) && is_finite((float) $raw) ? $raw + 0 : null;
    // The starting text: fixed decimals with `precision`, otherwise the number as it is; text that is not a number stays as typed.
    $text = match (true) {
        $number !== null && $precision !== null => number_format((float) $number, (int) $precision, '.', ''),
        $number !== null => (string) $raw,
        default => is_scalar($raw) ? (string) $raw : '',
    };
    $state = $status ?: ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $before = $addonBefore ?? '';
    $after = $addonAfter ?? '';
    $hasBefore = filled($before);
    $hasAfter = filled($after);
    $radius = Support::FIELD_RADIUS[$s];
    $radius = match (true) {
        $hasBefore && $hasAfter => 'rounded-none',
        $hasBefore => "{$radius} rounded-l-none",
        $hasAfter => "{$radius} rounded-r-none",
        default => $radius,
    };
    $editable = ! $disabled && ! $readonly;
    $pageClass = (string) $attributes->get('class');
    // Width: 90px by default; a width the page sets replaces it, a minimum or maximum bounds it.
    $stepper = $look === 'stepper';
    $width = preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', $pageClass) || preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:min-w-|max-w-)/', $pageClass) ? '' : ($stepper ? 'w-[144px]' : 'w-[90px]');
    $addon = 'flex shrink-0 items-center bg-surface-sunken text-ink-muted inset-ring inset-ring-border-strong';
    $id = Support::id('number');
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $config = \IspaTech\Element\Blade\Js::from([
        'value' => $number,
        'min' => is_finite((float) $min) ? $min + 0 : null,
        'max' => is_finite((float) $max) ? $max + 0 : null,
        'step' => $step + 0,
        'precision' => $precision === null ? null : (int) $precision,
        'keyboard' => (bool) $keyboard,
    ]);
    $stepperButton = 'flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-fast hover:bg-surface-sunken hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent motion-reduce:transition-none data-pending:invisible';
    $atMax = $number !== null && $number >= $max;
    $atMin = $number !== null && $number <= $min;
@endphp
<span {{ $attributes->only(['class', 'style'])->merge($attributes->whereStartsWith(['x-model', 'x-on:'])->getAttributes())->class(['i-input-number group/number inline-flex min-w-0 items-stretch align-middle', Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], $width])->merge(['x-data' => "ispaInputNumber({$config})", 'x-modelable' => 'value']) }} data-size="{{ $s }}" data-look="{{ $look }}">
    @if ($hasBefore)
        <span class="-mr-px rounded-l-lg {{ $addon }} {{ Support::FIELD_PADDING[$s] }}" data-part="addon-before">{{ $before }}</span>
    @endif
    <span class="relative flex min-w-0 flex-1 items-center overflow-hidden {{ Support::FIELD_BOX }} {{ $radius }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : '' }}" data-part="field" data-focus-ring>
        @if ($stepper && $controls)
            <button type="button" tabindex="-1" class="border-r border-border {{ $stepperButton }}" @disabled(! $editable || $atMin) aria-label="{{ __('ispa-element::element.input_number.decrease') }}" data-part="down" data-pending>
                <svg class="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12" /></svg>
            </button>
        @endif
        <input {{ $attributes->except(['class', 'style'])->whereDoesntStartWith(['x-model', 'x-on:'])->class(['h-full min-w-0 flex-1 bg-transparent py-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET, Support::FIELD_PADDING[$s], $stepper ? 'text-center' : ''])->merge(array_filter([
            'id' => $id,
            'type' => 'text',
            'inputmode' => $stepper && $precision !== null && (int) $precision === 0 ? 'numeric' : 'decimal',
            'autocomplete' => 'off',
            'role' => 'spinbutton',
            'name' => $name ?: null,
            'value' => $text,
            'aria-valuenow' => $number,
            'aria-valuemin' => is_finite((float) $min) ? $min : null,
            'aria-valuemax' => is_finite((float) $max) ? $max : null,
            'aria-invalid' => $state === 'error' ? 'true' : null,
            'aria-describedby' => $describedby,
            'placeholder' => $placeholder ?: null,
            'disabled' => $disabled,
            'readonly' => $readonly,
        ], fn ($v) => $v !== null && $v !== false)) }} />
        @if ($stepper && $controls)
            <button type="button" tabindex="-1" class="border-l border-border {{ $stepperButton }}" @disabled(! $editable || $atMax) aria-label="{{ __('ispa-element::element.input_number.increase') }}" data-part="up" data-pending>
                <svg class="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
            </button>
        @endif
        {{-- The buttons are for the pointer: the keyboard steps with the arrow keys, so they are not tab stops. They wait for Alpine. --}}
        @if (! $stepper && $controls && $editable)
            <span class="absolute inset-y-px right-px flex w-[22px] flex-col border-l border-border bg-surface opacity-0 transition-opacity duration-fast group-focus-within/number:opacity-100 group-hover/number:opacity-100 motion-reduce:transition-none" hidden data-part="controls">
                @foreach ([1, -1] as $direction)
                    <button
                        type="button"
                        tabindex="-1"
                        class="flex min-h-0 flex-1 cursor-pointer items-center justify-center text-ink-faint hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-40 {{ $direction === -1 ? 'border-t border-border' : '' }}"
                        @disabled($direction === 1 ? $atMax : $atMin)
                        aria-label="{{ $direction === 1 ? __('ispa-element::element.input_number.increase') : __('ispa-element::element.input_number.decrease') }}"
                        data-part="{{ $direction === 1 ? 'up' : 'down' }}"
                    >
                        <svg class="size-2.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="{{ $direction === 1 ? 'M4 13l6-6 6 6' : 'M4 7l6 6 6-6' }}" />
                        </svg>
                    </button>
                @endforeach
            </span>
        @endif
    </span>
    @if ($hasAfter)
        <span class="-ml-px rounded-r-lg {{ $addon }} {{ Support::FIELD_PADDING[$s] }}" data-part="addon-after">{{ $after }}</span>
    @endif
</span>
