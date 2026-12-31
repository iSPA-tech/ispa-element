{{--
  What it does: Count or dot on the corner of an element, or a status dot with a text.
  How to use it: props count, dot, overflow-count, show-zero, status, text, number-style, offset; slots default.
  Footprint: fixed, height 20px count, 6px dot.
  Vue twin: i-badge-count.
--}}
@props([
    'count' => null,
    'dot' => false,
    'overflowCount' => 99,
    'showZero' => false,
    'status' => '',
    'text' => '',
    // CSS properties of the count as `['background-color' => '#fff']`.
    'numberStyle' => null,
    // `[x, y]` in pixels, from the top right corner.
    'offset' => null,
])
@php
    $statuses = [
        'success' => 'bg-success-mark',
        'processing' => 'bg-info-mark',
        'default' => 'bg-ink-faint',
        'error' => 'bg-danger-mark',
        'warning' => 'bg-warning-mark',
    ];
    $wraps = $slot->isNotEmpty();
    $corner = 'absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 ring-1 ring-surface';
    $label = null;
    if ($count !== null && $count !== '') {
        if (! is_numeric($count)) {
            $label = (string) $count;
        } elseif (! ((float) $count === 0.0 && ! $showZero)) {
            $label = (float) $count > $overflowCount ? $overflowCount.'+' : (string) (0 + $count);
        }
    }
    $styles = [];
    if ($wraps && is_array($offset) && count($offset) >= 2) {
        $styles[] = 'margin-right: '.(-(float) $offset[0]).'px';
        $styles[] = 'margin-top: '.(float) $offset[1].'px';
    }
    foreach ((array) $numberStyle as $property => $value) {
        // Escaped once, where the `style` attribute is printed.
        $styles[] = $property.': '.$value;
    }
    $style = implode('; ', $styles);
@endphp
@if (filled($status))
    <span {{ $attributes->class('i-badge-count inline-flex items-center gap-2 align-middle') }}>
        <span class="size-1.5 shrink-0 rounded-full {{ $statuses[$status] ?? $statuses['default'] }}" aria-hidden="true" data-part="status"></span>
        @if (filled($text))
            <span class="text-sm text-ink" data-part="text">{{ $text }}</span>
        @endif
    </span>
@else
    <span {{ $attributes->class('i-badge-count relative inline-flex align-middle') }}>
        {{ $slot }}
        @if ($dot)
            <span @class(['size-1.5 rounded-full bg-danger-mark', $corner => $wraps]) @if ($style && $wraps) style="{{ $style }}" @endif data-part="dot"></span>
        @elseif ($label !== null)
            <span @class(['inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-medium text-white tabular-nums', $corner => $wraps]) @if ($style) style="{{ $style }}" @endif data-part="count">{{ $label }}</span>
        @endif
    </span>
@endif
