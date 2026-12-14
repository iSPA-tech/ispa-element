{{--
  What it does: Short hint that appears beside an element on hover and on keyboard focus.
  How to use it: props title, placement, open, mouseEnterDelay; slots default (the trigger), title (`<x-slot:title>`).
  Alpine (`ispaPopover`, with the hover and focus triggers) shows it after the delay on hover and at once on focus,
  hides it on leave, blur and Escape, and keeps it open while the pointer is on it. `open-change` carries the state.
  How it is linked: the hint is in the markup (`role="tooltip"`, hidden, with a generated id) and Alpine sets
  `aria-describedby` on the trigger. A disabled control is wrapped in the focusable span `data-part="trigger"`, which then
  takes the events and the `aria-describedby`.
  Deviation from the Vue twin: the root is an `inline-flex` element around the trigger (attributes land on it).
  Footprint: fixed, min-width the text, at most 320px.
  Vue twin: i-tooltip.
--}}
@props([
    'title' => '',
    'placement' => 'top',
    'open' => null,
    'mouseEnterDelay' => 0.1,
])
@php
    $hasTitle = filled((string) $title);
    $show = $open === true && $hasTitle;
    $id = \IspaTech\Element\Blade\Support::id('tooltip');
    $config = json_encode([
        'open' => $show,
        'trigger' => ['hover', 'focus'],
        'placement' => (string) $placement,
        'offset' => 6,
        'enterDelay' => (float) $mouseEnterDelay,
        'leaveDelay' => 0.1,
        'describe' => true,
        'disabled' => ! $hasTitle,
    ]);
@endphp
<div {{ $attributes->class('i-tooltip inline-flex')->merge(['x-data' => "ispaPopover({$config})", 'x-modelable' => 'open']) }}>
    <span class="inline-flex" data-part="trigger">{{ $slot }}</span>
    <div
        id="{{ $id }}"
        role="tooltip"
        class="fixed top-0 left-0 z-2100 w-max max-w-xs animate-fade-in rounded-md bg-ink px-2 py-1 text-xs font-medium wrap-break-word text-surface shadow-md expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left"
        data-part="panel"
        @if (! $show) hidden @endif
    >{{ $title }}</div>
</div>
