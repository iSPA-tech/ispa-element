{{--
  What it does: Two pictures of the same size laid over each other, with a handle the visitor drags or moves with the arrow keys to see the before and the after.
  How to use it: props before and after (['src' => ..., 'alt' => ...]), ratio (required, e.g. 16/9: without it this throws), modelValue (0 to 100, default 50), beforeLabel, afterLabel, label; slots none; events none (the range input's own input and change events bubble). Without JavaScript it is a static 50/50 split.
  Footprint: fluid, height set by ratio; the box exists before the pictures arrive.
  Vue twin: i-compare-slider.
--}}
@props([
    'before' => null,
    'after' => null,
    'ratio' => '',
    'modelValue' => 50,
    'beforeLabel' => '',
    'afterLabel' => '',
    'label' => '',
])
@php
    throw_if(blank($ratio), \InvalidArgumentException::class, 'compare-slider needs a ratio such as 16/9: without it the page jumps when the pictures arrive.');
    // Only a ratio reaches the style; anything else is left out, as in Vue, and never breaks a live page.
    $box = preg_match('/^\s*\d+(\.\d+)?(\s*\/\s*\d+(\.\d+)?)?\s*$/', (string) $ratio) === 1 ? ['aspect-ratio: '.trim((string) $ratio)] : [];
    $number = is_numeric($modelValue) && is_finite((float) $modelValue) ? (float) $modelValue : 50.0;
    $pos = min(100, max(0, $number));
    $pos = $pos == floor($pos) ? (int) $pos : round($pos, 2);
    $parts = array_map('trim', explode('/', (string) $ratio));
    $size = count($parts) === 2 && ctype_digit($parts[0]) && ctype_digit($parts[1]) && (int) $parts[0] > 0 && (int) $parts[1] > 0 ? ['width' => (int) $parts[0], 'height' => (int) $parts[1]] : [];
    $picture = fn ($item, string $key) => is_array($item) ? (string) ($item[$key] ?? '') : '';
    $config = \IspaTech\Element\Blade\Js::from(['value' => $pos]);
    $imageClass = 'pointer-events-none absolute inset-0 size-full object-cover';
    $chipClass = 'pointer-events-none absolute top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white';
@endphp
<div {{ $attributes->class('i-compare-slider relative isolate block w-full select-none overflow-hidden')->style([...$box, '--pos: '.$pos.'%']) }} dir="ltr" x-data="ispaCompareSlider({{ $config }})" x-bind:style="{ '--pos': pos + '%' }">
    <img class="{{ $imageClass }}" src="{{ $picture($after, 'src') }}" alt="{{ $picture($after, 'alt') }}" @foreach ($size as $name => $value) {{ $name }}="{{ $value }}" @endforeach loading="lazy" decoding="async" draggable="false">
    <img class="{{ $imageClass }}" src="{{ $picture($before, 'src') }}" alt="{{ $picture($before, 'alt') }}" @foreach ($size as $name => $value) {{ $name }}="{{ $value }}" @endforeach loading="lazy" decoding="async" draggable="false" style="clip-path: inset(0 calc(100% - var(--pos)) 0 0)">
    <span class="{{ $chipClass }} start-2" data-part="chip">{{ $beforeLabel !== '' ? $beforeLabel : __('ispa-element::element.compare_slider.before') }}</span>
    <span class="{{ $chipClass }} end-2" data-part="chip">{{ $afterLabel !== '' ? $afterLabel : __('ispa-element::element.compare_slider.after') }}</span>
    <input type="range" min="0" max="100" step="1" value="{{ $pos }}" hidden x-bind:hidden="false" class="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0 [&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none" aria-label="{{ $label !== '' ? $label : __('ispa-element::element.compare_slider.label') }}" aria-valuetext="{{ $pos }}%" x-bind:value="pos" x-bind:aria-valuetext="pos + '%'" x-on:input="set($event.target.value)">
    <span class="pointer-events-none absolute inset-y-0 left-(--pos) w-0.5 -translate-x-1/2 bg-white shadow-md" data-part="divider" aria-hidden="true"></span>
    <span class="pointer-events-none absolute top-1/2 left-(--pos) grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 shadow-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus" data-part="handle" aria-hidden="true">
        <svg class="size-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.78 5.22a.75.75 0 010 1.06L4.06 10l3.72 3.72a.75.75 0 11-1.06 1.06l-4.25-4.25a.75.75 0 010-1.06l4.25-4.25a.75.75 0 011.06 0zm4.44 0a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 11-1.06-1.06L15.94 10l-3.72-3.72a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
    </span>
</div>
