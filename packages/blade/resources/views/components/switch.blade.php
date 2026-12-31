{{--
  What it does: On/off control with a sliding knob, optional state text, and an optional title and description beside it.
  How to use it: props modelValue, name, valueOn, valueOff, textOn, textOff, title, desc, size, disabled, loading, colorOn, colorOff, showIcon, iconOn, iconOff, float; slots none.
  Alpine (`ispaSwitch`) toggles it, dispatches `change` with the value, and the value binds with `x-model` on the
  tag. `aria-*` attributes go to the button; every other attribute goes to the root.
  With a `name` it is a form field: a hidden input posts `valueOn` or `valueOff` (`true` and `false` post as 1 and 0), Alpine keeps
  it in step, it refills from `old()` and carries the error state of the name. The value is then compared as text, so the 1 of a
  database column is on. Without a `name` nothing is posted and the value must equal `valueOn` with its type.
  Vue twin: i-switch. `data-class-on` and `data-class-off` hold the classes Alpine swaps on a change.
--}}
@props([
    'modelValue' => null,
    'name' => '',
    'valueOn' => true,
    'valueOff' => false,
    'textOn' => '',
    'textOff' => '',
    'title' => '',
    'desc' => '',
    'size' => 'default',
    'disabled' => false,
    'loading' => false,
    'colorOn' => 'success',
    'colorOff' => 'default',
    'showIcon' => false,
    // Deprecated: font-icon classes used instead of the drawn check and cross.
    'iconOn' => '',
    'iconOff' => '',
    'float' => 'left',
])
@php
    // Track fill, and icon colour on the white knob.
    $tones = [
        'default' => ['track' => 'bg-border-strong', 'icon' => 'text-base-500'],
        'secondary' => ['track' => 'bg-ink-faint', 'icon' => 'text-base-500'],
        'primary' => ['track' => 'bg-primary-mark', 'icon' => 'text-primary-mark'],
        'success' => ['track' => 'bg-success', 'icon' => 'text-success'],
        'warning' => ['track' => 'bg-warning', 'icon' => 'text-warning'],
        'danger' => ['track' => 'bg-danger', 'icon' => 'text-danger'],
        'info' => ['track' => 'bg-info', 'icon' => 'text-info'],
    ];
    // The knob travels 20px (translate-x-5) in every size.
    $sizes = [
        // A slim track with the knob overlapping it.
        'small' => ['control' => 'h-5 w-10', 'track' => 'inset-0.5', 'knob' => 'start-0 top-0 size-5 border border-border'],
        'default' => ['control' => 'h-6 w-11', 'track' => 'inset-0', 'knob' => 'start-0.5 top-0.5 size-5'],
        'big' => ['control' => 'h-7 w-12', 'track' => 'inset-0', 'knob' => 'start-0.5 top-0.5 size-6 border border-border'],
    ];
    $field = \IspaTech\Element\Blade\Support::field($name === '' ? null : $name, $modelValue);
    $text = fn ($v) => is_bool($v) ? ($v ? '1' : '0') : (is_scalar($v) ? (string) $v : '');
    $checked = $name === '' ? $modelValue === $valueOn : $field['value'] !== null && $text($field['value']) === $text($valueOn);
    $dimensions = $sizes[$size] ?? $sizes['default'];
    $on = $tones[$colorOn] ?? $tones['success'];
    $off = $tones[$colorOff] ?? $tones['default'];
    // Forced colours replaces the colours of the track and the white knob: a border and system colours tell on from off.
    $on['track'] .= ' forced-colors:border-[Highlight] forced-colors:bg-[Highlight]';
    $off['track'] .= ' forced-colors:border-[CanvasText]';
    $on['icon'] .= ' forced-colors:text-[Highlight]';
    $off['icon'] .= ' forced-colors:text-[Canvas]';
    $tone = $checked ? $on : $off;
    $hasText = filled($title) || filled($desc);
    // With only `textOn`, it shows in both states.
    $offText = $textOff ?: $textOn;
    $label = $checked ? $textOn : $offText;
    $hasLabel = filled($textOn) || filled($textOff);

    $id = \IspaTech\Element\Blade\Support::id('switch');
    $labelledBy = trim((filled($title) ? "{$id}-title " : '').($hasLabel ? "{$id}-label" : ''));
    // A value that is neither on nor off becomes a clean "off".
    $config = \IspaTech\Element\Blade\Js::from(['value' => $checked ? $valueOn : $valueOff, 'on' => $valueOn, 'off' => $valueOff]);
    $describedby = $attributes->get('aria-describedby') ?? (filled($desc) ? "{$id}-desc" : null);
    $describedby = collect([$describedby, $field['describedby']])->filter()->implode(' ') ?: null;
    $knobOn = 'translate-x-5 rtl:-translate-x-5 forced-colors:bg-[HighlightText]';
    $knobOff = 'forced-colors:bg-[CanvasText]';
@endphp
<div {{ $attributes->whereDoesntStartWith('aria-')->class(['i-switch items-center justify-between', $hasText ? 'flex' : 'inline-flex'])->merge(['x-data' => "ispaSwitch({$config})", 'x-modelable' => 'value']) }}>
    @if ($name !== '')
        <input type="hidden" name="{{ $name }}" value="{{ $text($checked ? $valueOn : $valueOff) }}" data-on="{{ $text($valueOn) }}" data-off="{{ $text($valueOff) }}" @disabled($disabled) data-part="input" />
    @endif
    @if ($hasText)
        <span @class(['mr-3 flex flex-col', 'grow' => $float === 'right']) data-part="text">
            @if (filled($title))
                <span id="{{ $id }}-title" class="block text-sm font-medium text-ink">{{ $title }}</span>
            @endif
            @if (filled($desc))
                <span id="{{ $id }}-desc" class="text-sm leading-normal text-ink-muted">{{ $desc }}</span>
            @endif
        </span>
    @endif
    {{-- A native button: Space and Enter toggle it, and `disabled` takes it out of the tab order. Loading does not: the element plugin stops
         the press of a button that is `aria-disabled` and `aria-busy`. --}}
    <button {{ $attributes->whereStartsWith('aria-')->except('aria-describedby')->class(['relative inline-flex shrink-0 cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 forced-colors:aria-disabled:text-[GrayText]', $dimensions['control'], 'mr-auto' => ! $hasLabel])->merge([
        'id' => "{$id}-control",
        'type' => 'button',
        'role' => 'switch',
        'aria-checked' => $checked ? 'true' : 'false',
        'aria-labelledby' => $labelledBy ?: null,
        'aria-describedby' => $describedby,
        'aria-invalid' => $field['invalid'] ? 'true' : null,
        'aria-busy' => $loading ? 'true' : null,
        'aria-disabled' => $loading && ! $disabled ? 'true' : null,
        'disabled' => $disabled,
    ]) }}>
        <span
            class="absolute rounded-full transition-colors duration-base ease-standard motion-reduce:transition-none forced-colors:border {{ $dimensions['track'] }} {{ $tone['track'] }}"
            aria-hidden="true"
            data-part="track"
            data-class-on="{{ $on['track'] }}"
            data-class-off="{{ $off['track'] }}"
        ></span>
        <span
            class="absolute rounded-full bg-white shadow transition-[translate] duration-base ease-spring motion-reduce:transition-none {{ $dimensions['knob'] }} {{ $checked ? $knobOn : $knobOff }}"
            aria-hidden="true"
            data-part="knob"
            data-class-on="{{ $knobOn }}"
            data-class-off="{{ $knobOff }}"
        >
            @if ($loading)
                {{-- motion-reduce: an endless turn never settles under the tokens clamp; the ring stands still there. --}}
                <span class="absolute inset-1 animate-spin rounded-full border-2 border-current border-r-transparent text-ink-faint motion-reduce:animate-none forced-colors:text-[GrayText] forced-colors:border-r-transparent {{ $checked ? 'forced-colors:border-[Highlight]' : 'forced-colors:border-[Canvas]' }}" aria-hidden="true" data-part="spinner" data-class-on="forced-colors:border-[Highlight]" data-class-off="forced-colors:border-[Canvas]"></span>
            @elseif ($showIcon)
                <span
                    class="absolute inset-0 flex items-center justify-center transition-opacity duration-base ease-standard motion-reduce:transition-none {{ $tone['icon'] }} {{ $checked ? 'opacity-0' : 'opacity-100' }}"
                    aria-hidden="true"
                    data-part="icon"
                    data-class-on="{{ $on['icon'] }} opacity-0"
                    data-class-off="{{ $off['icon'] }} opacity-100"
                >
                    @if (filled($iconOff))
                        <i class="{{ $iconOff }}"></i>
                    @else
                        <svg class="size-3" fill="none" viewBox="0 0 12 12"><path d="M4 8l2-2m0 0l2-2M6 6L4 4m2 2l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                    @endif
                </span>
                <span
                    class="absolute inset-0 flex items-center justify-center transition-opacity duration-base ease-standard motion-reduce:transition-none {{ $tone['icon'] }} {{ $checked ? 'opacity-100' : 'opacity-0' }}"
                    aria-hidden="true"
                    data-part="icon"
                    data-class-on="{{ $on['icon'] }} opacity-100"
                    data-class-off="{{ $off['icon'] }} opacity-0"
                >
                    @if (filled($iconOn))
                        <i class="{{ $iconOn }}"></i>
                    @else
                        <svg class="size-3" fill="currentColor" viewBox="0 0 12 12"><path d="M3.707 5.293a1 1 0 00-1.414 1.414l1.414-1.414zM5 8l-.707.707a1 1 0 001.414 0L5 8zm4.707-3.293a1 1 0 00-1.414-1.414l1.414 1.414zm-7.414 2l2 2 1.414-1.414-2-2-1.414 1.414zm3.414 2l4-4-1.414-1.414-4 4 1.414 1.414z" /></svg>
                    @endif
                </span>
            @endif
        </span>
    </button>
    @if ($hasLabel)
        {{-- A real label for the button, so a click on the text toggles the switch. --}}
        <label
            id="{{ $id }}-label"
            for="{{ $id }}-control"
            class="ml-3 mr-auto text-sm font-medium {{ $checked ? 'text-ink' : 'text-ink-muted' }} {{ $disabled || $loading ? 'cursor-not-allowed' : 'cursor-pointer' }}"
            data-class-on="text-ink"
            data-class-off="text-ink-muted"
            data-text-on="{{ $textOn }}"
            data-text-off="{{ $offText }}"
            @if (! filled($label)) hidden @endif
        >{{ $label }}</label>
    @endif
</div>
