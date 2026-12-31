{{--
  What it does: A block of text cut to a number of lines, with a button that shows the rest and takes it back.
  How to use it: props lines, moreLabel, lessLabel; slots default; events none. The button is added by the script only when the text is cut off. Without JavaScript the whole text is shown.
  Footprint: fluid, height the chosen number of lines, plus one row for the button until the text is measured.
  Vue twin: i-read-more.
--}}
@props([
    'lines' => 3,
    'moreLabel' => '',
    'lessLabel' => '',
])
@php
    $id = \IspaTech\Element\Blade\Support::id('read-more');
    $count = max(1, (int) $lines);
    $more = $moreLabel !== '' ? $moreLabel : __('ispa-element::element.read_more.more');
    $less = $lessLabel !== '' ? $lessLabel : __('ispa-element::element.read_more.less');
    $config = \IspaTech\Element\Blade\Js::from(['lines' => $count]);
@endphp
<div {{ $attributes->class('i-read-more') }} data-state="collapsed" x-data="ispaReadMore({{ $config }})" x-bind:data-state="expanded ? 'expanded' : 'collapsed'">
    <div id="{{ $id }}" class="overflow-hidden line-clamp-[var(--lines)]" x-bind:class="{ 'line-clamp-none': expanded, 'line-clamp-[var(--lines)]': ! expanded }" style="--lines: {{ $count }}" data-part="body">{{ $slot }}</div>
    <div class="data-[measured=false]:min-h-9" data-measured="false" x-bind:data-measured="measured" data-part="row">
        <button type="button" class="-ms-1 inline-flex min-h-9 items-center rounded px-1 text-sm font-medium text-primary-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" aria-controls="{{ $id }}" aria-expanded="false" hidden x-bind:hidden="! showButton" x-bind:aria-expanded="expanded" x-on:click="toggle()" data-part="toggle">
            <span x-show="! expanded">{{ $more }}</span>
            <span x-show="expanded" style="display: none">{{ $less }}</span>
        </button>
    </div>
    {{-- Without JavaScript no button can open the text, so it is shown whole. Custom CSS because no utility reaches a `noscript` block. --}}
    <noscript><style>#{{ $id }}{display:block;-webkit-line-clamp:unset;overflow:visible}</style></noscript>
</div>
