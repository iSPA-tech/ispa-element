{{--
  What it does: Round or square picture of a person or an account, with the initials of `alt` (or a slot, or a person icon) in its place when there is no picture.
  How to use it: props src, alt, size, shape; slots default. A picture that fails to load gives way to the fallback (needs Alpine) and the avatar fires an `error` event.
  Footprint: fixed, 32px default, 24px small, 40px large, or the number of pixels.
  Vue twin: i-avatar.
--}}
@props([
    'src' => '',
    'alt' => '',
    'size' => 'default',
    'shape' => 'circle',
])
@php
    $named = ['small' => 'size-6 text-xs', 'default' => 'size-8 text-sm', 'large' => 'size-10 text-base'];
    $pixels = is_numeric($size) ? (int) $size : null;
    $sizeClass = $pixels !== null ? 'size-(--avatar-size) text-(length:--avatar-font)' : ($named[$size] ?? $named['default']);
    // A number of pixels is data, so it goes in as a custom property that the utilities read.
    $sizeStyle = $pixels !== null ? '--avatar-size: '.$pixels.'px; --avatar-font: '.round($pixels / 2).'px' : null;
    $initials = collect(preg_split('/\s+/u', trim((string) $alt), -1, PREG_SPLIT_NO_EMPTY))
        ->take(2)
        ->map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)))
        ->implode('');
    $hasImage = filled($src);
@endphp
<span {{ $attributes->class([
    'i-avatar relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-surface-sunken align-middle text-ink-muted select-none',
    $sizeClass,
    $shape === 'square' ? 'rounded-lg' : 'rounded-full',
]) }} @if ($sizeStyle) style="{{ $sizeStyle }}" @endif data-shape="{{ $shape === 'square' ? 'square' : 'circle' }}">
    @if ($hasImage)
        <img
            class="size-full object-cover"
            src="{{ $src }}"
            alt="{{ $alt }}"
            data-part="image"
            x-data
            x-init="$nextTick(() => { if ($el.complete && ! $el.naturalWidth) $el.dispatchEvent(new Event('error')) })"
            x-on:error="$el.hidden = true; $el.nextElementSibling.hidden = false; $el.parentElement.dispatchEvent(new CustomEvent('error', { bubbles: true, detail: $event }))"
        />
    @endif
    <span class="flex items-center justify-center leading-none whitespace-nowrap" @if (filled($alt)) role="img" aria-label="{{ $alt }}" @endif @if ($hasImage) hidden @endif data-part="fallback">
        @if ($slot->isNotEmpty())
            {{ $slot }}
        @elseif ($initials !== '')
            <span aria-hidden="true">{{ $initials }}</span>
        @else
            <svg class="size-[60%]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 7c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H3V17z" /></svg>
        @endif
    </span>
</span>
