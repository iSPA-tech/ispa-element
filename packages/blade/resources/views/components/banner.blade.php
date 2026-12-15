{{--
  What it does: The shared frame for an announcement strip, a cookie or consent notice and a corner pop-up, fixed to the window and remembered once dismissed; it carries no legal text.
  How to use it: props variant (announcement, consent or popup), placement, storageKey, dismissible, dismissFor, modelValue, label; slots default (the text) and actions (the site's own buttons, which can call close()). The markup is written hidden and the script `ispaBanner` shows it after reading storage, so a cached page stays cacheable. Without JavaScript it stays hidden.
  Footprint: fluid, its content; always fixed to the window, never in the page flow.
  Vue twin: i-banner.
--}}
@props([
    'variant' => 'announcement',
    'placement' => '',
    'storageKey' => '',
    'dismissible' => true,
    'dismissFor' => 0,
    'modelValue' => true,
    'label' => '',
])
@php
    $kind = in_array($variant, ['consent', 'popup'], true) ? $variant : 'announcement';
    $place = in_array($placement, ['top', 'bottom', 'bottom-start', 'bottom-end'], true) ? $placement : ($kind === 'announcement' ? 'top' : ($kind === 'consent' ? 'bottom' : 'bottom-end'));
    $placeClass = [
        'top' => 'inset-x-0 top-0',
        'bottom' => 'inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)]',
        'bottom-start' => 'bottom-4 left-4 max-w-sm',
        'bottom-end' => 'right-4 bottom-4 max-w-sm',
    ][$place];
    $frame = $kind === 'announcement' ? 'bg-primary text-on-primary' : 'rounded-xl bg-surface text-ink shadow-lg inset-ring inset-ring-border-strong m-4 sm:m-0';
    $config = \Illuminate\Support\Js::from(['key' => (string) $storageKey, 'days' => max(0, (int) $dismissFor), 'variant' => $kind]);
@endphp
<div {{ $attributes->class("i-banner fixed z-1000 expressive:animate-pop-in {$placeClass}") }} hidden role="{{ $kind === 'announcement' ? 'region' : 'dialog' }}" @if ($kind !== 'announcement') aria-modal="false" @endif @if ($label !== '') aria-label="{{ $label }}" @endif data-variant="{{ $kind }}" x-data="ispaBanner({{ $config }})">
    <div class="flex items-start gap-3 p-4 text-sm {{ $frame }}">
        <div class="min-w-0 flex-1" data-part="content">{{ $slot }}</div>
@isset($actions)
        <div class="flex shrink-0 flex-wrap items-center gap-2" data-part="actions">{{ $actions }}</div>
@endisset
@if ($dismissible && $modelValue !== null)
        <button type="button" data-part="close" class="-m-1 grid size-8 shrink-0 place-items-center rounded-md opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" aria-label="{{ __('ispa-element::element.banner.close') }}" x-on:click="close()"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg></button>
@endif
    </div>
</div>
