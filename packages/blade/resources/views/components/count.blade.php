{{--
  What it does: Formatted number that counts up when it scrolls into view, by counting or by rolling its digits like an odometer.
  How to use it: props value, mode, format, placeholder, duration; slots none. The number is formatted on the
  server for the application language; Alpine (`x-ispa-count`) moves it. To follow an Alpine value, put
  `x-ispa-count="expression"` on the tag: it replaces the fixed value.
  Vue twin: i-count.
--}}
@props([
    'value' => null,
    'mode' => 'countup',
    'format' => [],
    'placeholder' => '—',
    'duration' => 'base',
])
@php
    $number = is_numeric($value) ? $value + 0 : null;
    $format = (array) $format;
    $text = $number === null ? (string) $placeholder : \IspaTech\Element\Blade\Support::formatNumber($number, $format);
    $odometer = $mode === 'odometer' && $number !== null;
    $durations = [
        'instant' => 'duration-instant',
        'fast' => 'duration-fast',
        'base' => 'duration-base',
        'slow' => 'duration-slow',
        'slower' => 'duration-slower',
        'slowest' => 'duration-slowest',
    ];
    $duration = isset($durations[$duration]) ? $duration : 'base';
    $directive = $mode === 'odometer' ? 'x-ispa-count.odometer' : 'x-ispa-count';
    $bindings = ['x-data' => '', $directive => json_encode($number), 'data-duration' => $duration === 'base' ? null : $duration, 'data-placeholder' => $placeholder === '—' ? null : $placeholder];
    if ($format) {
        $bindings['data-format'] = json_encode($format);
    }
    // A caller's own x-ispa-count expression replaces the fixed value.
    if ($attributes->has('x-ispa-count') || $attributes->has('x-ispa-count.odometer')) {
        unset($bindings[$directive]);
    }
@endphp
<span {{ $attributes->merge($bindings) }}>@if ($odometer)<span data-part="value" aria-hidden="true" class="inline-flex tabular-nums">@foreach (\IspaTech\Element\Blade\Support::digits($text) as $c)@if ($c['digit'] === null)<span class="whitespace-pre" data-key="s{{ $c['char'] }}">{{ $c['char'] }}</span>@else<span data-part="digit-column" class="h-[1lh] overflow-clip" data-key="d"><span class="flex flex-col translate-y-[calc(var(--d)*-1lh)] transition-[translate] ease-smooth motion-reduce:transition-none {{ $durations[$duration] }}" style="--d: {{ $c['digit'] }}">@for ($n = 0; $n < 10; $n++)<span class="h-[1lh]">{{ $n }}</span>@endfor</span></span>@endif @endforeach</span><span data-part="final-text" class="sr-only">{{ $text }}</span>@else<span data-part="value">{{ $text }}</span>@endif</span>
