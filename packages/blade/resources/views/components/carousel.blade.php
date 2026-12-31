{{--
  What it does: A horizontal strip of slides that snap into place, with arrows, dots and an optional autoplay that can always be paused.
  How to use it: props label, modelValue (the slide shown first), perView, loop, autoplay, interval, arrows, dots, aspect; slot default holds one <x-ispa::carousel-item> per slide. The script `ispaCarousel` runs the arrows, dots and pause button; without it the strip still scrolls and snaps.
  Footprint: fluid, the height of the tallest slide or the ratio set by aspect.
  Vue twin: i-carousel.
--}}
@props([
    'label' => '',
    'modelValue' => 0,
    'perView' => 1,
    'loop' => false,
    'autoplay' => false,
    'interval' => 5000,
    'arrows' => true,
    'dots' => true,
    'aspect' => '',
])
@php
    $perView = (int) $perView;
    $widths = '[&>*]:basis-full'.($perView === 2 ? ' sm:[&>*]:basis-1/2' : ($perView === 3 ? ' sm:[&>*]:basis-1/2 lg:[&>*]:basis-1/3' : ''));
    $ratio = preg_match('/^[0-9.]+\s*\/\s*[0-9.]+$/', (string) $aspect) ? trim((string) $aspect) : '';
    $config = \IspaTech\Element\Blade\Js::from(['loop' => (bool) $loop, 'autoplay' => (bool) $autoplay, 'interval' => max(500, (int) $interval), 'start' => max(0, (int) $modelValue)]);
    $arrow = 'absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-40';
@endphp
<div {{ $attributes->class('i-carousel relative') }} role="region" aria-roledescription="carousel" @if ($label !== '') aria-label="{{ $label }}" @endif x-data="ispaCarousel({{ $config }})" data-slide-label="{{ __('ispa-element::element.carousel.slide') }}" data-go-label="{{ __('ispa-element::element.carousel.go') }}" data-pause-label="{{ __('ispa-element::element.carousel.pause') }}" data-play-label="{{ __('ispa-element::element.carousel.play') }}">
    <div data-part="viewport" tabindex="0" class="relative flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-scrollbar]:hidden {{ $widths }}" @if ($ratio !== '') style="--carousel-aspect: {{ $ratio }}" @endif x-on:keydown="key($event)">{{ $slot }}</div>
    <span class="sr-only" aria-live="{{ $autoplay ? 'off' : 'polite' }}" x-bind:aria-live="playing ? 'off' : 'polite'" aria-atomic="true" data-part="status" x-text="status"></span>
@if ($arrows)
    <button type="button" data-part="previous" class="{{ $arrow }} left-2" aria-label="{{ __('ispa-element::element.carousel.prev') }}" x-on:click="prev()" x-bind:disabled="atStart" x-bind:hidden="total < 2" hidden><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clip-rule="evenodd" /></svg></button>
    <button type="button" data-part="next" class="{{ $arrow }} right-2" aria-label="{{ __('ispa-element::element.carousel.next') }}" x-on:click="next()" x-bind:disabled="atEnd" x-bind:hidden="total < 2" hidden><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd" /></svg></button>
@endif
@if ($dots || $autoplay)
    <div class="mt-3 flex items-center justify-center gap-3" x-bind:hidden="total < 2" hidden>
    @if ($dots)
        <div class="flex items-center gap-2">
            <template x-for="n in positions" x-bind:key="n"><button type="button" data-part="dot" class="size-2.5 rounded-full bg-border-strong hover:bg-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus expressive:transition-transform expressive:duration-fast expressive:ease-spring" x-bind:class="n - 1 === active ? 'scale-125 bg-primary hover:bg-primary' : ''" x-bind:aria-label="goLabel(n)" x-bind:aria-current="n - 1 === active ? 'true' : null" x-on:click="goTo(n - 1)"></button></template>
        </div>
    @endif
    @if ($autoplay)
        <button type="button" data-part="pause" class="grid size-7 place-items-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden" aria-label="{{ __('ispa-element::element.carousel.pause') }}" x-on:click="toggle()" x-bind:aria-label="playing ? $root.dataset.pauseLabel : $root.dataset.playLabel"><svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path x-show="! playing" hidden d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /><path x-show="playing" d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg></button>
    @endif
    </div>
@endif
</div>
