{{--
  What it does: A picture that reserves its space before it loads, so the page never jumps, with a placeholder, an error fallback and the right loading priority.
  How to use it: props src, alt, width, height, ratio, srcset, sizes, priority, placeholder, blur, fit, fallback; slots fallback; events none (the wrapper gets data-state).
  Footprint: fluid, height set by width and height, or by ratio; the box exists before the file arrives.
  Vue twin: i-image.
--}}
@props([
    'src' => '',
    'alt' => '',
    'width' => null,
    'height' => null,
    'ratio' => '',
    'srcset' => '',
    'sizes' => '',
    'priority' => false,
    'placeholder' => 'skeleton',
    'blur' => '',
    'fit' => 'cover',
    'fallback' => '',
])
@php
    // Only a ratio and only a tiny image in a data URI reach the style.
    $isRatio = fn ($value) => preg_match('/^\s*\d+(\.\d+)?(\s*\/\s*\d+(\.\d+)?)?\s*$/', (string) $value) === 1;
    $box = $isRatio($ratio) ? trim((string) $ratio) : (filled($width) && filled($height) && $isRatio("{$width} / {$height}") ? "{$width} / {$height}" : '');
    // A missing size is a mistake of the page's author; a malformed one is only left out, as in Vue.
    throw_if($box === '' && blank($ratio) && (blank($width) || blank($height)), \InvalidArgumentException::class, 'image needs width and height, or ratio: without them the page jumps when the picture arrives.');
    $showPlaceholder = ! $priority && $placeholder !== 'none';
    $blurred = $placeholder === 'blur' && preg_match('/^data:image\/[^\'"\\\\\n]*$/', (string) $blur) === 1;
@endphp
<div {{ $attributes->class('i-image group relative block w-full overflow-hidden')->style($box === '' ? [] : ['aspect-ratio: '.$box]) }} data-state="loading" x-data="ispaImage()">
    @if ($showPlaceholder)
        <div @class(['absolute inset-0 group-data-[state=loaded]:opacity-0 expressive:transition-opacity expressive:duration-base expressive:ease-standard', $blurred ? 'scale-110 bg-cover bg-center blur-lg' : 'bg-border bg-linear-to-r from-transparent via-surface-sunken to-transparent bg-size-[200%_100%] bg-no-repeat animate-shimmer motion-reduce:animate-none motion-reduce:bg-none']) @if ($blurred) style="background-image: url('{{ $blur }}')" @endif data-part="placeholder" aria-hidden="true"></div>
    @endif
    <img @class(['relative block size-full', $fit === 'contain' ? 'object-contain' : 'object-cover'])
        src="{{ $src }}" alt="{{ $alt }}"
        @if (filled($width)) width="{{ $width }}" @endif
        @if (filled($height)) height="{{ $height }}" @endif
        @if (filled($srcset)) srcset="{{ $srcset }}" @endif
        @if (filled($sizes)) sizes="{{ $sizes }}" @endif
        loading="{{ $priority ? 'eager' : 'lazy' }}" @if ($priority) fetchpriority="high" @endif decoding="async">
    <div class="absolute inset-0 grid place-items-center bg-surface-sunken p-4 text-center text-sm text-ink-muted" data-part="fallback" @if (filled($alt)) role="img" aria-label="{{ $alt }}" @else aria-hidden="true" @endif hidden>{{ filled($fallback) ? $fallback : (filled($alt) ? __('ispa-element::element.image.error') : '') }}</div>
</div>
