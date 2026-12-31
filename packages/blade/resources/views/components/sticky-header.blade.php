{{--
  What it does: The site's header, stuck to the top of the window, that slides away while the visitor scrolls down and comes back as soon as they scroll up.
  How to use it: props hide, offset, elevate, as; slots default (the site's own header content); events none. Without JavaScript it is a plain sticky header.
  Footprint: fluid, the height of its content; it keeps its place in the page flow.
  Vue twin: i-sticky-header.
--}}
@props([
    'hide' => true,
    'offset' => 64,
    'elevate' => true,
    'as' => 'header',
])
@php
    $tag = preg_match('/^[a-z][a-z0-9]*$/i', (string) $as) ? strtolower((string) $as) : 'header';
    $config = \IspaTech\Element\Blade\Js::from(['hide' => (bool) $hide, 'offset' => (int) $offset]);
    $classes = ['i-sticky-header sticky top-0 z-30 bg-surface transition-[translate] duration-base ease-standard data-[state=hidden]:-translate-y-full data-[state=hidden]:focus-within:translate-y-0'];
    if ($elevate) {
        $classes[] = 'border-b border-transparent not-data-[state=top]:border-border not-data-[state=top]:shadow-md';
    }
@endphp
<{{ $tag }} {{ $attributes->class($classes) }} data-state="top" x-data="ispaStickyHeader({{ $config }})" x-bind:data-state="state">{{ $slot }}</{{ $tag }}>
