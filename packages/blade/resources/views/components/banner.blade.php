{{--
  What it does: The shared frame for an announcement strip, a cookie or consent notice and a corner pop-up, fixed to the window and remembered once dismissed; it carries no legal text.
  How to use it: props variant (announcement, consent or popup), placement, storageKey, dismissible, dismissFor, modelValue, label, messages, interval; slots default (the text) and actions (the site's own buttons, which can call close()). The markup is written hidden and the script `ispaBanner` shows it after reading storage, so a cached page stays cacheable. Without JavaScript it stays hidden.
  `messages` is an array of plain-text strings (escaped, no markup) that replaces the default slot; two or more rotate every `interval` ms (at least 1000, default 5000) with previous, pause and next buttons. Rotation waits for hover, focus inside and a hidden page, never runs under reduced motion, and a manual change is announced politely.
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
    'messages' => [],
    'interval' => 5000,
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
    $list = array_values(array_map('strval', array_filter(is_iterable($messages) ? [...$messages] : [], fn ($m) => is_scalar($m) && (string) $m !== '')));
    $rotates = count($list) > 1;
    $settings = ['key' => (string) $storageKey, 'days' => max(0, (int) $dismissFor), 'variant' => $kind];
    if ($modelValue === false) {
        $settings['open'] = false;
    }
    if ($rotates) {
        $settings += ['messages' => $list, 'interval' => max(1000, (int) $interval)];
    }
    $config = \IspaTech\Element\Blade\Js::from($settings);
    $rotateButton = 'grid size-8 shrink-0 place-items-center rounded-md opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
@endphp
<div {{ $attributes->class("i-banner fixed z-1000 expressive:animate-pop-in {$placeClass}") }} hidden role="{{ $kind === 'announcement' ? 'region' : 'dialog' }}" @if ($kind !== 'announcement') aria-modal="false" @endif @if ($label !== '') aria-label="{{ $label }}" @endif data-variant="{{ $kind }}" x-data="ispaBanner({{ $config }})">
    <div class="flex items-start gap-3 p-4 text-sm {{ $frame }}">
        <div class="min-w-0 flex-1" data-part="content">
@if ($list !== [])
            {{-- Every message sits in the same cell, so the box is as tall as the longest and nothing moves; only the current one is seen or read. --}}
            <div class="grid" data-part="messages">
@foreach ($list as $i => $message)
                <p class="col-start-1 row-start-1 break-words data-[current=false]:invisible data-[current=false]:opacity-0 expressive:transition-[opacity,visibility] expressive:duration-base motion-reduce:transition-none" data-current="{{ $i === 0 ? 'true' : 'false' }}" @if ($rotates) x-bind:data-current="index === {{ $i }} ? 'true' : 'false'" @endif>{{ $message }}</p>
@endforeach
            </div>
@if ($rotates)
            {{-- Empty while it rotates by itself; filled when the person moves it, so a screen reader says the new message once. --}}
            <p class="sr-only" aria-live="polite" data-part="live" x-text="live"></p>
@endif
@else
            {{ $slot }}
@endif
        </div>
@if ($rotates)
        <div class="flex shrink-0 items-center" data-part="rotate">
            <button type="button" data-part="previous" class="{{ $rotateButton }}" aria-label="{{ __('ispa-element::element.banner.previous') }}" x-on:click="previous()"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M11.78 5.22a.75.75 0 010 1.06L8.06 10l3.72 3.72a.75.75 0 11-1.06 1.06l-4.25-4.25a.75.75 0 010-1.06l4.25-4.25a.75.75 0 011.06 0z" clip-rule="evenodd" /></svg></button>
            <button type="button" data-part="toggle" class="{{ $rotateButton }}" hidden x-bind:hidden="!canPlay" aria-label="{{ __('ispa-element::element.banner.pause') }}" x-bind:aria-label="manual ? {{ \IspaTech\Element\Blade\Js::from(__('ispa-element::element.banner.play')) }} : {{ \IspaTech\Element\Blade\Js::from(__('ispa-element::element.banner.pause')) }}" x-on:click="toggle()">
                <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" hidden x-bind:hidden="!manual"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /></svg>
                <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" x-bind:hidden="manual"><path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg>
            </button>
            <button type="button" data-part="next" class="{{ $rotateButton }}" aria-label="{{ __('ispa-element::element.banner.next') }}" x-on:click="next()"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M8.22 5.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg></button>
        </div>
@endif
@isset($actions)
        <div class="flex shrink-0 flex-wrap items-center gap-2" data-part="actions">{{ $actions }}</div>
@endisset
@if ($dismissible && $modelValue !== null)
        <button type="button" data-part="close" class="-m-1 grid size-8 shrink-0 place-items-center rounded-md opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" aria-label="{{ __('ispa-element::element.banner.close') }}" x-on:click="close()"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg></button>
@endif
    </div>
</div>
