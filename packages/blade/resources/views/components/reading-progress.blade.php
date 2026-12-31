{{--
  What it does: A thin bar fixed to the top or bottom of the window that fills as the visitor reads down the page or through one article.
  How to use it: props target (a CSS selector, empty for the whole page), position, color; slots none; events none. Put it once in the layout. Without JavaScript the bar stays empty.
  Footprint: fluid, height 4px.
  Vue twin: i-reading-progress.
--}}
@props([
    'target' => '',
    'position' => 'top',
    'color' => 'primary',
])
@php
    $colors = ['primary' => 'bg-primary', 'info' => 'bg-info', 'success' => 'bg-success', 'warning' => 'bg-warning', 'danger' => 'bg-danger'];
    $config = \IspaTech\Element\Blade\Js::from(['target' => (string) $target]);
@endphp
<div {{ $attributes->class(['i-reading-progress pointer-events-none fixed inset-x-0 z-50 h-1', $position === 'bottom' ? 'bottom-0' : 'top-0']) }} aria-hidden="true" x-data="ispaReadingProgress({{ $config }})">
    <div data-part="bar" class="h-full origin-left rtl:origin-right {{ $colors[$color] ?? $colors['primary'] }}" style="transform: scaleX(0)" x-bind:style="{ transform: 'scaleX(' + scale + ')' }"></div>
</div>
