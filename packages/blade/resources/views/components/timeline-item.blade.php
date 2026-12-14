{{--
  What it does: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
  How to use it: props color; slots default.
  Footprint: fluid, the dot and 24px of space for the line.
  Vue twin: i-timeline-item.
--}}
@props(['color' => 'blue'])
@php
    $dots = [
        'blue' => 'bg-blue-500',
        'green' => 'bg-green-500',
        'red' => 'bg-red-500',
        'gray' => 'bg-base-400',
        'processing' => 'bg-info',
        'success' => 'bg-success',
        'warning' => 'bg-warning',
        'error' => 'bg-danger',
    ];
    $value = trim((string) $color);
    $custom = ! isset($dots[$color]) && preg_match('/^(#([0-9a-f]{3}|[0-9a-f]{6})|rgba?\(.+\))$/i', $value) ? 'background-color: '.e($value) : null;
    $dot = $custom ? '' : ($dots[$color] ?? $dots['blue']);
@endphp
<li {{ $attributes->class('i-timeline-item group/timeline relative m-0 list-none pb-5 pl-6 text-sm text-ink last:pb-0') }}>
    {{-- The line runs from the dot to the next item, and is left out after the last. --}}
    <span class="absolute top-4 -bottom-1.5 left-1 w-0.5 bg-border group-last/timeline:hidden" aria-hidden="true" data-part="line"></span>
    <span class="absolute top-1.5 left-0 size-2.5 rounded-full ring-2 ring-surface {{ $dot }}" @if ($custom) style="{{ $custom }}" @endif aria-hidden="true" data-part="dot"></span>
    <div data-part="content">{{ $slot }}</div>
</li>
