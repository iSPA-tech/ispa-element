{{--
  What it does: Loading ring, alone or over a block of content that is being loaded.
  How to use it: props spinning, tip, size; slots default, indicator (replaces the ring).
  Around content, the content stays in place, dimmed and out of reach (`inert`), with the ring over its centre.
  Footprint: fluid.
  Vue twin: i-spin. The Vue `indicator` node prop is the `indicator` slot here.
--}}
@props([
    'spinning' => true,
    'tip' => '',
    'size' => 'default',
])
@php
    $sizes = ['small' => 'size-4', 'default' => 'size-5', 'large' => 'size-8'];
    $ring = $sizes[$size] ?? $sizes['default'];
@endphp
@if ($slot->isNotEmpty())
    <div {{ $attributes->class('i-spin relative') }}>
        <div @class(['opacity-50 transition-opacity duration-base select-none motion-reduce:transition-none' => $spinning]) @if ($spinning) inert aria-busy="true" @endif data-part="content">{{ $slot }}</div>
        @if ($spinning)
            <div class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary-mark" role="status" data-part="overlay">
                @isset($indicator){{ $indicator }}@else<span class="animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none {{ $ring }}" aria-hidden="true" data-part="indicator"></span>@endisset
                @if (filled($tip))
                    <span class="text-sm text-ink-muted" data-part="tip">{{ $tip }}</span>
                @else
                    <span class="sr-only">{{ __('ispa-element::element.spin.loading') }}</span>
                @endif
            </div>
        @endif
    </div>
@elseif ($spinning)
    <span {{ $attributes->class('i-spin inline-flex flex-col items-center gap-2 align-middle text-primary-mark') }} role="status">
        @isset($indicator){{ $indicator }}@else<span class="animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none {{ $ring }}" aria-hidden="true" data-part="indicator"></span>@endisset
        @if (filled($tip))
            <span class="text-sm text-ink-muted" data-part="tip">{{ $tip }}</span>
        @else
            <span class="sr-only">{{ __('ispa-element::element.spin.loading') }}</span>
        @endif
    </span>
@endif
