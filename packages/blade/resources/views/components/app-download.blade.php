{{--
  What it does: Links to the App Store and Google Play for a mobile app, as plain text buttons that the site may swap for its own store badges, with an optional QR code on wide screens.
  How to use it: props ios, android, appName, qr, size; slots ios-badge, android-badge (named so because `ios` and `android` are the address attributes here). The links are plain `href`s. The script `ispaAppDownload` writes the platform to `data-platform`, and only the colours of the visitor's own store link change; the QR block shows from md by CSS alone.
  Footprint: fluid, min-width the longest store text on one line at 320px, or the links stack, height one row of 44px, 48px or 56px links; the QR block (120px plus caption) shows from md and sits beside the links.
  Vue twin: i-app-download (its slots are named `ios` and `android`).
--}}
@props([
    'ios' => '',
    'android' => '',
    'appName' => '',
    'qr' => '',
    'size' => 'base',
])
@php
    $iosText = __('ispa-element::element.app_download.app_store');
    $androidText = __('ispa-element::element.app_download.google_play');
    $groupName = $appName !== '' ? str_replace('{app}', $appName, __('ispa-element::element.app_download.label')) : __('ispa-element::element.app_download.label_default');
    $iosBadge = isset($iosBadge) && filled($iosBadge) ? $iosBadge : null;
    $androidBadge = isset($androidBadge) && filled($androidBadge) ? $androidBadge : null;
    // A badge in the slot names the link by its own text or alt, so no label is written over it.
    $name = fn (string $label, bool $badge) => $appName !== '' && ! $badge ? $label.', '.$appName : null;
    $sizes = ['sm' => 'min-h-11 px-3 text-sm', 'base' => 'min-h-12 px-4 text-base', 'lg' => 'min-h-14 px-6 text-base'];
    $sizeClass = $sizes[$size] ?? $sizes['base'];
    // Both links share one look until the platform is known; then only the colours of the visitor's own store change.
    $look = 'inline-flex items-center justify-center rounded-md bg-surface text-center font-medium text-ink inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none';
    $iosPrimary = 'group-data-[platform=ios]/app:bg-primary group-data-[platform=ios]/app:text-on-primary group-data-[platform=ios]/app:inset-ring-transparent group-data-[platform=ios]/app:hover:bg-primary-hover';
    $androidPrimary = 'group-data-[platform=android]/app:bg-primary group-data-[platform=android]/app:text-on-primary group-data-[platform=android]/app:inset-ring-transparent group-data-[platform=android]/app:hover:bg-primary-hover';
    $badgeClass = 'inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
@endphp
<div {{ $attributes->class('i-app-download group/app flex flex-wrap items-center gap-x-6 gap-y-4')->merge(['data-size' => $size]) }} x-data="ispaAppDownload">
    <div class="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap" role="group" aria-label="{{ $groupName }}" data-part="group">
@if ($ios !== '')
        <a href="{{ $ios }}" class="{{ $iosBadge ? $badgeClass : $look.' '.$sizeClass.' '.$iosPrimary }}"@if ($name($iosText, (bool) $iosBadge)) aria-label="{{ $name($iosText, (bool) $iosBadge) }}"@endif data-store="ios">{{ $iosBadge ?? $iosText }}</a>
@endif
@if ($android !== '')
        <a href="{{ $android }}" class="{{ $androidBadge ? $badgeClass : $look.' '.$sizeClass.' '.$androidPrimary }}"@if ($name($androidText, (bool) $androidBadge)) aria-label="{{ $name($androidText, (bool) $androidBadge) }}"@endif data-store="android">{{ $androidBadge ?? $androidText }}</a>
@endif
    </div>
@if ($qr !== '')
    {{-- Shown from md up by CSS alone, so a phone never draws a code to scan from itself. --}}
    <div class="hidden flex-col items-center gap-2 md:flex" data-part="qr">
        <x-ispa::qr-code :value="$qr" :size="120" />
        <p class="max-w-40 text-center text-sm text-ink-muted" data-part="caption">{{ __('ispa-element::element.app_download.scan') }}</p>
    </div>
@endif
</div>
