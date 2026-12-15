{{--
  What it does: One slide of a carousel, a group named by its place in the strip.
  How to use it: no props; slot default (the slide). The carousel gives it its width, its snap position and its name "Slide n of N".
  Footprint: fluid, one carousel width divided by perView.
  Vue twin: i-carousel-item.
--}}
<div {{ $attributes->class('i-carousel-item aspect-(--carousel-aspect) min-w-0 shrink-0 grow-0 snap-start') }} role="group" aria-roledescription="slide">{{ $slot }}</div>
