{{--
  What it does: A row of customer or partner logos, a wrapped static grid by default and an endless slow loop when autoplay is on, always with a pause control.
  How to use it: props autoplay, duration, direction, pauseOnHover, label, pauseLabel, playLabel; slots default (the logos, each with real alt text); events none. The script `ispaMarquee` runs the pause button.
  Footprint: fluid, height the tallest logo; the loop never changes it.
  Vue twin: i-logo-marquee.
--}}
@props([
    'autoplay' => false,
    'duration' => 40,
    'direction' => 'left',
    'pauseOnHover' => true,
    'label' => '',
    'pauseLabel' => '',
    'playLabel' => '',
])
@php
    $seconds = is_numeric($duration) && (float) $duration > 0 ? (float) $duration : 40;
    // A plain attribute such as autoplay="false" arrives as text.
    $autoplay = filter_var($autoplay, FILTER_VALIDATE_BOOLEAN);
    $pauseOnHover = filter_var($pauseOnHover, FILTER_VALIDATE_BOOLEAN);
    $pause = $pauseLabel ?: __('ispa-element::element.logo_marquee.pause');
    $play = $playLabel ?: __('ispa-element::element.logo_marquee.play');
    $trackClass = 'flex w-max items-center motion-safe:animate-marquee motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center group-data-[paused=true]:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]'
        .($pauseOnHover ? ' hover:[animation-play-state:paused]' : '')
        .($direction === 'right' ? ' [animation-direction:reverse]' : '');
    $copyClass = 'flex shrink-0 items-center gap-x-12 pr-12 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6 motion-reduce:pr-0';
@endphp
<div {{ $attributes->class('i-logo-marquee group relative') }} @if ($label !== '') role="region" aria-label="{{ $label }}" @endif data-paused="false" @if ($autoplay) x-data="ispaMarquee()" data-pause="{{ $pause }}" data-play="{{ $play }}" @endif>
@if (! $autoplay)
    <div data-part="track" class="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">{{ $slot }}</div>
@else
    <div class="overflow-hidden">
        <div data-part="track" class="{{ $trackClass }}" style="--marquee-duration: {{ $seconds }}s">
            <div data-part="copy" class="{{ $copyClass }}">{{ $slot }}</div>
            <div data-part="copy" class="{{ $copyClass }} motion-reduce:hidden" aria-hidden="true" inert>{{ $slot }}</div>
        </div>
    </div>
    <button type="button" class="mx-auto mt-4 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden" aria-label="{{ $pause }}" x-on:click="toggle()" x-bind:aria-label="paused ? $root.dataset.play : $root.dataset.pause">
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path x-show="paused" hidden d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /><path x-show="!paused" d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg>
        <span x-text="paused ? $root.dataset.play : $root.dataset.pause">{{ $pause }}</span>
    </button>
@endif
</div>
