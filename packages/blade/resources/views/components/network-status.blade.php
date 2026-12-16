{{--
  What it does: A small bar that says when the connection is lost and for a moment when it is back.
  How to use it: props placement; slots none; events none. Put it once in the layout. Without JavaScript the bar stays hidden.
  Footprint: fluid, nothing while online; one or two lines of text while shown.
  Vue twin: i-network-status.
--}}
@props([
    'placement' => 'bottom',
])
@php
    $edge = $placement === 'top' ? 'top-4' : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]';
@endphp
<div {{ $attributes->class('i-network-status group') }} role="status" data-state="online" data-placement="{{ $placement === 'top' ? 'top' : 'bottom' }}" x-data="ispaNetworkStatus()" x-bind:data-state="state">
    <div class="fixed inset-x-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-lg bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg inset-ring inset-ring-border-strong transition-[opacity,translate] duration-base ease-standard starting:translate-y-2 starting:opacity-0 {{ $edge }}" data-part="bar" hidden x-bind:hidden="state === 'online'">
        <span class="size-2 shrink-0 rounded-full bg-success group-data-[state=offline]:bg-warning" data-part="dot" aria-hidden="true"></span>
        <span data-part="message" x-bind:hidden="state !== 'offline'">{{ __('ispa-element::element.network_status.offline') }}</span>
        <span data-part="message" hidden x-bind:hidden="state !== 'restored'">{{ __('ispa-element::element.network_status.online') }}</span>
    </div>
</div>
