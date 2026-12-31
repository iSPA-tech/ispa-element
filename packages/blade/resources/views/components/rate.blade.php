{{--
  What it does: Row of stars that shows a score, or lets a person give one, in whole or half steps.
  How to use it: props modelValue, value, name, count, allowHalf, allowClear, disabled; slots none.
  A radio group drawn as stars, so it works without JavaScript: one native radio for each score from 0 to `count`
  (every half with `allowHalf`), the chosen one is the score, and it posts under `name` and refills from `old()`. The
  arrow keys move between the radios as they do for any radio group. The stars fill from CSS alone (the later siblings
  of the chosen radio), and the pointer adds a preview of the stars under it. With `allowClear` (Alpine, inline) a click
  on the chosen star chooses 0. `disabled` shows the score only: an image labelled "3.5 of 5 stars", with no radios.
  `class` and `style` go to the root; `aria-label` and `aria-labelledby` name the group.
  Vue twin: i-rate.
--}}
@props([
    'modelValue' => 0,
    'value' => null,
    'name' => '',
    'count' => 5,
    'allowHalf' => false,
    'allowClear' => true,
    'disabled' => false,
])
@php
    use IspaTech\Element\Blade\Support;

    $count = max(0, (int) $count);
    $step = $allowHalf ? 0.5 : 1;
    $field = Support::field($name === '' ? null : $name, $value ?? $modelValue);
    $score = min($count, max(0, is_numeric($field['value']) ? (float) $field['value'] : 0.0));
    $number = fn (float $n) => rtrim(rtrim(number_format($n, 1, '.', ''), '0'), '.') ?: '0';
    $label = fn (float $n) => __('ispa-element::element.rate.value', ['value' => $number($n), 'count' => $count]);
    $base = Support::id('rate');
    $inputName = $name !== '' ? $name : $base;
    $chosen = round($score / $step) * $step;
    $star = 'M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z';
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    // Each star is one unit (a whole star) or two (its left and right halves); a unit is worth `value`.
    $units = [];
    for ($n = 1; $n <= $count; $n++) {
        if ($allowHalf) {
            $units[] = ['value' => $n - 0.5, 'star' => $n, 'half' => 'left'];
        }
        $units[] = ['value' => (float) $n, 'star' => $n, 'half' => $allowHalf ? 'right' : null];
    }
@endphp
@if ($disabled)
    <span {{ $attributes->class('i-rate inline-flex items-center gap-2 rounded-sm leading-none outline-0')->merge(['role' => 'img', 'aria-label' => $attributes->has('aria-labelledby') ? null : $label($score)]) }}>
        @for ($n = 1; $n <= $count; $n++)
            @php($fill = $score >= $n ? 'full' : ($allowHalf && $score >= $n - 0.5 ? 'half' : 'none'))
            <span class="relative inline-block size-[1em] text-border-strong" data-star="{{ $n }}" data-fill="{{ $fill }}">
                <svg class="absolute inset-0 size-[1em]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ $star }}" /></svg>
                <span class="absolute inset-y-0 left-0 overflow-hidden text-amber-400 {{ $fill === 'full' ? 'w-full' : ($fill === 'half' ? 'w-1/2' : 'w-0') }}" aria-hidden="true">
                    <svg class="size-[1em] max-w-none" viewBox="0 0 20 20" fill="currentColor"><path d="{{ $star }}" /></svg>
                </span>
            </span>
        @endfor
    </span>
@else
    <span {{ $attributes->class('i-rate inline-flex items-center rounded-sm leading-none outline-0 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus')->merge(array_filter([
        'role' => 'radiogroup',
        'aria-invalid' => $field['invalid'] ? 'true' : null,
        'aria-describedby' => $describedby,
        'x-data' => $allowClear ? '{ was: null }' : null,
        ...Support::beside($attributes, [
            'x-on:pointerdown' => $allowClear ? "was = \$event.target.closest('label')?.nextElementSibling?.checked ? \$event.target.closest('label').nextElementSibling : null" : null,
            'x-on:click' => $allowClear ? "if (was && \$event.target === was) { was = null; \$root.querySelector('[data-zero]').click() }" : null,
        ])->getAttributes(),
    ])) }}>
        {{-- No stars: the first radio, so a score of 0 posts too and the arrow keys can go back to it. --}}
        <input type="radio" class="sr-only" name="{{ $inputName }}" value="0" aria-label="{{ $label(0) }}" @checked($chosen == 0) data-zero />
        @foreach ($units as $index => $unit)
            @php($id = "{$base}-{$index}")
            {{-- A unit fills when it is the chosen one or lies before it: its label has the chosen radio among its later siblings. --}}
            <label
                for="{{ $id }}"
                class="relative inline-block h-[1em] cursor-pointer overflow-hidden text-border-strong hover:text-amber-400 has-[~input:checked]:text-amber-400 has-[~label:hover]:text-amber-400 expressive:transition-transform expressive:duration-fast expressive:hover:scale-110 {{ $unit['half'] === null || $unit['half'] === 'left' ? ($loop->first ? '' : 'ml-2') : '' }} {{ $unit['half'] === null ? 'w-[1em]' : 'w-[0.5em]' }}"
                data-star="{{ $unit['star'] }}"
                data-value="{{ $number($unit['value']) }}"
                @if ($unit['half'] === 'left') data-half @endif
            >
                <svg class="size-[1em] max-w-none {{ $unit['half'] === 'right' ? '-ml-[0.5em]' : '' }}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ $star }}" /></svg>
            </label>
            <input id="{{ $id }}" type="radio" class="sr-only" name="{{ $inputName }}" value="{{ $number($unit['value']) }}" aria-label="{{ $label($unit['value']) }}" @checked($chosen > 0 && abs($unit['value'] - $chosen) < 0.001) />
        @endforeach
    </span>
@endif
