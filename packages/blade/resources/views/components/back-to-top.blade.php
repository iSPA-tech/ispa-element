{{--
  What it does: A round button that appears after the visitor has scrolled down and takes them back to the top of the page, with an optional ring showing how far they have read.
  How to use it: props threshold, progress, position, label; slots none; events none. Put it once in the layout. Without JavaScript it stays hidden.
  Footprint: fixed, min-width 44px, height 44px.
  Vue twin: i-back-to-top.
--}}
@props([
    'threshold' => 400,
    'progress' => false,
    'position' => 'end',
    'label' => '',
])
@php
    $name = $label !== '' ? $label : __('ispa-element::element.back_to_top.label');
    $config = \IspaTech\Element\Blade\Js::from(['threshold' => (int) $threshold]);
@endphp
<button {{ $attributes->class(['i-back-to-top fixed z-40 grid size-11 place-items-center rounded-full bg-surface text-ink shadow-lg inset-ring inset-ring-border-strong transition-[opacity,translate] duration-base ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[state=hidden]:pointer-events-none data-[state=hidden]:translate-y-2 data-[state=hidden]:opacity-0', $position === 'start' ? 'start-4 bottom-[calc(1rem+var(--ispa-float-offset-start,0px))]' : 'end-4 bottom-[calc(1rem+var(--ispa-float-offset-end,0px))]']) }} type="button" data-state="hidden" tabindex="-1" aria-hidden="true" aria-label="{{ $name }}" x-data="ispaBackToTop({{ $config }})" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:click' => 'go()']) }} x-bind:data-state="shown ? 'shown' : 'hidden'" x-bind:tabindex="shown ? null : -1" x-bind:aria-hidden="shown ? null : 'true'">
@if ($progress)
    <svg data-part="ring" class="pointer-events-none absolute inset-0 size-full -rotate-90 rtl:rotate-90 rtl:-scale-x-100" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <circle cx="22" cy="22" r="20" pathLength="100" class="stroke-primary" stroke-width="2" stroke-linecap="round" stroke-dasharray="100" data-part="ring-bar" style="stroke-dashoffset: 100" x-bind:style="{ strokeDashoffset: dashoffset }" />
    </svg>
@endif
    <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 17a.75.75 0 01-.75-.75V5.612L5.29 9.77a.75.75 0 01-1.08-1.04l5.25-5.5a.75.75 0 011.08 0l5.25 5.5a.75.75 0 11-1.08 1.04l-3.96-4.158V16.25A.75.75 0 0110 17z" clip-rule="evenodd" /></svg>
</button>
