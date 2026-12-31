{{--
  What it does: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
  How to use it: props color; slots default. Inside a `<x-ispa::timeline progress>` the item is lit (`data-state`), has a line fill, and its dot follows the progress instead of `color`.
  Footprint: fluid, the dot and 24px of space for the line.
  Vue twin: i-timeline-item.
--}}
@aware(['progress' => false])
@props(['color' => 'blue'])
@php
    $dots = [
        'blue' => 'bg-blue-500',
        'green' => 'bg-green-500',
        'red' => 'bg-red-500',
        'gray' => 'bg-base-400',
        'processing' => 'bg-info-mark',
        'success' => 'bg-success-mark',
        'warning' => 'bg-warning-mark',
        'error' => 'bg-danger-mark',
    ];
    $progress = (bool) $progress;
    $fill = $progress ? null : \IspaTech\Element\Blade\Support::cssColor($color);
    $custom = $fill ? 'background-color: '.$fill : null;
    $dot = $progress ? 'bg-base-300 transition-colors duration-base motion-reduce:transition-none [[data-state=lit]>&]:bg-primary-mark' : ($custom ? '' : ($dots[$color] ?? $dots['blue']));
@endphp
{{-- The variants below look at the parent only, so a timeline inside an item keeps its own lines and states. --}}
<li {{ $attributes->class('i-timeline-item relative m-0 list-none pb-5 pl-6 text-sm text-ink last:pb-0') }} @if ($progress) data-state="lit" @endif>
    {{-- The line runs from the dot to the next item, and is left out after the last. --}}
    <span class="absolute top-4 -bottom-1.5 left-1 w-0.5 bg-border [:last-child>&]:hidden" aria-hidden="true" data-part="line">@if ($progress)<span class="absolute inset-0 origin-top scale-y-(--fill) bg-primary-mark [--fill:1]" data-part="line-fill"></span>@endif</span>
    <span class="absolute top-1.5 left-0 size-2.5 rounded-full ring-2 ring-surface {{ $dot }}" @if ($custom) style="{{ $custom }}" @endif aria-hidden="true" data-part="dot"></span>
    <div data-part="content">{{ $slot }}</div>
</li>
