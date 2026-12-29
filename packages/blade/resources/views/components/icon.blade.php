{{--
  What it does: Single-path SVG icon, looked up by name in `config('ispa-element.icons')` or drawn from a raw path.
  How to use it: props icon, path, size, label. `label` names an icon that has no text beside it; without it the icon is hidden from screen readers. `size` is a number of pixels, or a CSS length as a string. The icon takes the current text colour.
  Footprint: fixed, 24px by default.
  Vue twin: i-icon.
--}}
@props([
    'icon' => 'reload-alert',
    'path' => null,
    'size' => null,
    'label' => '',
])
@php
    $d = filled($path) ? $path : (filled($icon) ? \IspaTech\Element\Blade\Support::icon((string) $icon) : null);
    $dimension = $size === null || $size === '' ? '24px' : (is_numeric($size) ? $size.'px' : (string) $size);
@endphp
@if ($d)
    <svg {{ $attributes->class('cms-icon inline-block shrink-0') }} width="{{ $dimension }}" height="{{ $dimension }}" viewBox="0 0 24 24" fill="currentColor" @if (filled($label)) role="img" aria-label="{{ $label }}" @elseif (! $attributes->has('aria-label')) aria-hidden="true" @endif><path d="{{ $d }}" /></svg>
@endif
