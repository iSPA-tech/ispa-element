{{--
  What it does: A grid of image thumbnails that open the full image in a dialog with previous and next, a counter, a caption, swipe and zoom.
  How to use it: props items (a list of ['src' => ..., 'thumb' => ..., 'alt' => ..., 'caption' => ..., 'width' => ..., 'height' => ...]), columns, ratio, modelValue (kept for the Vue twin; the Blade lightbox starts closed). Each thumbnail is a real link to the full file, so it works without JavaScript; the script `ispaLightbox` opens the dialog.
  Footprint: fluid, rows of the chosen ratio; the dialog never changes the page height.
  Vue twin: i-lightbox.
--}}
@props([
    'items' => [],
    'columns' => 3,
    'ratio' => '4/3',
    'modelValue' => null,
])
@php
    $list = array_values(array_filter((array) $items, fn ($item) => is_array($item) && isset($item['src']) && is_string($item['src'])));
    // A `data:` picture keeps its link, without which the keyboard cannot reach the thumbnail; browsers never open such an address as a page.
    $fileHref = fn (string $src): ?string => \IspaTech\Element\Blade\Support::safeHref($src) ?? (preg_match('/^\s*data:image\//i', $src) ? $src : null);
    $columns = (int) $columns;
    $grid = $columns === 4 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : ($columns === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3');
    $shape = preg_match('/^[0-9.]+\s*\/\s*[0-9.]+$/', (string) $ratio) ? trim((string) $ratio) : '4/3';
    $round = 'absolute z-10 grid size-10 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
@endphp
<div {{ $attributes->class('i-lightbox') }} x-data="ispaLightbox()" data-counter-label="{{ __('ispa-element::element.lightbox.counter') }}">
    <div data-part="grid" class="grid gap-3 {{ $grid }}">
@foreach ($list as $i => $item)
        <a @if ($href = $fileHref($item['src'])) href="{{ $href }}" @else data-src="{{ $item['src'] }}" @endif data-part="thumbnail" @if (! empty($item['caption'])) data-caption="{{ $item['caption'] }}" @endif class="block overflow-hidden rounded-lg bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" style="aspect-ratio: {{ $shape }}" x-on:click="openFrom($event, {{ $i }})"><img src="{{ $item['thumb'] ?? $item['src'] }}" alt="{{ $item['alt'] ?? '' }}" @if (! empty($item['width'])) width="{{ (int) $item['width'] }}" @endif @if (! empty($item['height'])) height="{{ (int) $item['height'] }}" @endif loading="lazy" decoding="async" class="size-full object-cover"></a>
@endforeach
    </div>
@if ($list !== [])
    <dialog data-part="dialog" class="fixed inset-0 m-0 size-full max-h-none max-w-none bg-transparent p-0 text-white backdrop:bg-black/85 expressive:animate-pop-in" x-bind:aria-label="name" x-on:cancel="onCancel($event)" x-on:mousedown="onMousedown($event)" x-on:click="onMaskClick($event)" x-on:keydown="key($event)">
        <div data-mask class="relative flex size-full flex-col items-center justify-center gap-3 p-4">
            <button type="button" data-part="close" class="{{ $round }} top-4 right-4" aria-label="{{ __('ispa-element::element.lightbox.close') }}" x-on:click="close()"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg></button>
            <button type="button" data-part="zoom" class="{{ $round }} top-4 left-4" aria-label="{{ __('ispa-element::element.lightbox.zoom') }}" aria-pressed="false" x-on:click="toggleZoom()" x-bind:aria-pressed="zoom > 1"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9zm6.25-2.5a.75.75 0 011.5 0v1.75h1.75a.75.75 0 010 1.5H9.75v1.75a.75.75 0 01-1.5 0V9.75H6.5a.75.75 0 010-1.5h1.75V6.5z" clip-rule="evenodd" /></svg></button>
    @if (count($list) > 1)
            <button type="button" data-part="previous" class="{{ $round }} top-1/2 left-4 -translate-y-1/2" aria-label="{{ __('ispa-element::element.lightbox.prev') }}" x-on:click="move(-1)"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clip-rule="evenodd" /></svg></button>
            <button type="button" data-part="next" class="{{ $round }} top-1/2 right-4 -translate-y-1/2" aria-label="{{ __('ispa-element::element.lightbox.next') }}" x-on:click="move(1)"><svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd" /></svg></button>
    @endif
            <div data-part="stage" class="flex max-h-[80vh] max-w-full touch-pan-y items-center justify-center overflow-hidden" x-on:pointerdown="onDown($event)" x-on:pointerup="onUp($event)" x-on:pointermove="onMove($event)">
                <img data-part="image" alt="" class="max-h-[80vh] max-w-full select-none object-contain expressive:animate-fade-in expressive:transition-[scale] expressive:duration-base expressive:ease-smooth" x-bind:class="zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'" x-bind:src="src" x-bind:alt="alt" x-bind:style="{ scale: zoom, transformOrigin: origin }" draggable="false" x-on:click="onImageClick()">
            </div>
            <p data-part="caption" class="m-0 text-center text-sm empty:hidden" x-text="caption"></p>
            <p data-part="counter" class="m-0 text-xs text-white/70" x-text="counter"></p>
        </div>
    </dialog>
@endif
</div>
