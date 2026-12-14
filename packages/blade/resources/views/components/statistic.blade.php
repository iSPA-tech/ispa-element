{{--
  What it does: A number with a title, formatted for the locale, with an optional prefix and suffix.
  How to use it: props title, value, precision, prefix, suffix, value-style; slots title, prefix, suffix.
  Footprint: fluid.
  Vue twin: i-statistic.
--}}
@props([
    'title' => '',
    'value' => 0,
    'precision' => null,
    'prefix' => '',
    'suffix' => '',
    // CSS properties of the value as `['color' => 'red']`.
    'valueStyle' => null,
])
@php
    $numeric = $value !== null && $value !== '' && is_numeric($value) ? 0 + $value : null;
    $format = $precision === null ? [] : ['minimumFractionDigits' => (int) $precision, 'maximumFractionDigits' => (int) $precision];
    // `x-ispa-count="expression"` on the tag follows an Alpine value: it belongs to the number, not to the box around it.
    $countBindings = $attributes->whereStartsWith('x-ispa-count');
    $attributes = $attributes->whereDoesntStartWith('x-ispa-count');
    $style = collect((array) $valueStyle)->map(fn ($v, $p) => e($p).': '.e($v))->implode('; ');
@endphp
<div {{ $attributes->class('i-statistic') }}>
    @if (filled((string) $title))
        <div class="mb-1 text-sm text-ink-muted" data-part="title">{{ $title }}</div>
    @endif
    <div class="flex flex-wrap items-baseline gap-x-1 text-2xl font-semibold text-ink tabular-nums" @if ($style) style="{{ $style }}" @endif data-part="value">
        @if (filled((string) $prefix))
            <span data-part="prefix">{{ $prefix }}</span>
        @endif
        @if ($numeric !== null)
            <x-ispa::count :value="$numeric" :format="$format" :attributes="$countBindings" />
        @else
            <span>{{ $value }}</span>
        @endif
        @if (filled((string) $suffix))
            <span class="text-base font-medium" data-part="suffix">{{ $suffix }}</span>
        @endif
    </div>
</div>
