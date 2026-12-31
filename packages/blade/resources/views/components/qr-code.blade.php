{{--
  What it does: A QR code for a link or a short text, drawn as one SVG path that stays sharp at any size, with an optional centre icon and a download button.
  How to use it: props value, size, ecc, icon, label, download, color; slots none; events none. The server writes an empty square of the final size and the script draws the code in it, so nothing moves; without JavaScript the value is written as text.
  Footprint: fixed, min-width the size (default 160px), height the size, plus the download button when it is on.
  Vue twin: i-qr-code.
--}}
@props([
    'value' => '',
    'size' => 160,
    'ecc' => 'M',
    'icon' => '',
    'label' => '',
    'download' => false,
    'color' => 'ink',
])
@php
    $name = $label !== '' ? $label : __('ispa-element::element.qr_code.label');
    $level = $icon !== '' ? 'H' : (in_array($ecc, ['L', 'M', 'Q', 'H'], true) ? $ecc : 'M');
    $config = \IspaTech\Element\Blade\Js::from(['value' => (string) $value, 'ecc' => $level]);
    $side = (int) $size.'px';
@endphp
<div {{ $attributes->class('i-qr-code inline-flex flex-col items-start gap-2') }} data-state="loading" x-data="ispaQrCode({{ $config }})">
    <div class="relative shrink-0" style="width: {{ $side }}; height: {{ $side }}" data-part="frame">
        <svg role="img" aria-label="{{ $name }}" viewBox="0 0 1 1" shape-rendering="crispEdges" class="size-full rounded-lg bg-white inset-ring inset-ring-border {{ $color === 'primary' ? 'text-brand-700' : 'text-base-900' }}" style="display: none" x-show="ready" x-bind:view-box.camel="box"><path fill="currentColor" d="" x-bind:d="d" /></svg>
@if ($icon !== '')
        <img src="{{ $icon }}" alt="" class="absolute top-1/2 left-1/2 size-1/5 -translate-1/2 rounded-md bg-white object-contain p-[1.5%]" data-part="icon" style="display: none" x-show="ready" />
@endif
        <div class="grid size-full place-items-center rounded-lg border border-border-strong p-3 text-center text-sm text-ink-muted" data-part="error" style="display: none" x-show="failed">{{ __('ispa-element::element.qr_code.error') }}</div>
        <noscript><span class="absolute inset-0 grid place-items-center overflow-hidden break-all rounded-lg border border-border-strong p-2 text-center text-sm text-ink">{{ $value }}</span></noscript>
    </div>
@if ($download)
    <button type="button" class="inline-flex min-h-8 items-center rounded-md px-2 text-sm font-medium text-primary-ink underline underline-offset-2 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" data-part="download" style="display: none" x-show="ready" x-on:click="save()">{{ __('ispa-element::element.qr_code.download') }}</button>
@endif
</div>
