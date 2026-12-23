{{--
  What it does: One line of short news items that scrolls slowly and always has a pause button, or a strip that scrolls by hand when the visitor asks for less motion.
  How to use it: props items, title, autoplay, speed, duration, pauseOnHover; slots default (the items as one element each, a link or a `<span>`; used when `items` is empty); events none. The script `ispaTicker` adds the second copy, starts the loop and runs the pause button.
  Footprint: fluid, height one text line; the loop never changes it.
  Deviation from the Vue twin: the default slot takes the items when `items` is empty.
  Vue twin: i-ticker.
--}}
@props([
    'items' => [],
    'title' => '',
    'autoplay' => true,
    'speed' => 60,
    'duration' => 0,
    'pauseOnHover' => true,
])
@php
    $entries = collect(is_array($items) ? $items : [])
        ->filter(fn ($item) => is_array($item) && filled($item['label'] ?? null))
        ->values();
    $loop = filter_var($autoplay, FILTER_VALIDATE_BOOLEAN);
    // A set duration is written here; without one the script measures the line and keeps it at `speed` pixels a second.
    $seconds = is_numeric($duration) && (float) $duration > 0 ? (float) $duration : 0;
    $pace = is_numeric($speed) && (float) $speed > 0 ? (float) $speed : 60;
    $name = $title !== '' ? $title : __('ispa-element::element.ticker.label');
    $pause = __('ispa-element::element.ticker.pause');
    $play = __('ispa-element::element.ticker.play');
    // The loop's animation rule sits in :where() so it stays one class specific: the pause rules (button, hidden tab,
    // hover, focus) then win on specificity, also in sites that build Tailwind with `important`, where `!` decides nothing.
    $trackClass = 'flex w-max items-center motion-safe:[:where(.group[data-loop=true])_&]:animate-marquee motion-reduce:animate-none group-data-[paused=true]:[animation-play-state:paused]! group-data-[hidden=true]:[animation-play-state:paused]! has-[:focus]:[animation-play-state:paused]!'
        .(filter_var($pauseOnHover, FILTER_VALIDATE_BOOLEAN) ? ' hover:[animation-play-state:paused]!' : '');
    $itemClass = 'flex shrink-0 items-center gap-2 whitespace-nowrap after:mx-5 after:size-1 after:shrink-0 after:rounded-full after:bg-ink-faint';
    $linkClass = 'rounded-sm text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    $slotItemClass = '[&>*]:flex [&>*]:shrink-0 [&>*]:items-center [&>*]:gap-2 [&>*]:whitespace-nowrap [&>*]:after:mx-5 [&>*]:after:size-1 [&>*]:after:shrink-0 [&>*]:after:rounded-full [&>*]:after:bg-ink-faint';
@endphp
<div {{ $attributes->class('i-ticker group flex min-h-10 items-center gap-3 text-sm') }} role="region" aria-label="{{ $name }}" data-loop="false" data-paused="false" data-hidden="false" data-pause="{{ $pause }}" data-play="{{ $play }}" x-data="ispaTicker({ autoplay: {{ $loop ? 'true' : 'false' }}, speed: {{ $pace }}, duration: {{ $seconds }} })">
@if ($title !== '')
    <span class="shrink-0 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary-ink" data-part="title">{{ $title }}</span>
@endif
    <div class="min-w-0 flex-1 overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [scrollbar-width:thin] @if ($loop) motion-safe:group-data-[loop=true]:overflow-hidden @endif" data-part="viewport" tabindex="0">
        <div data-part="track" class="{{ $trackClass }}"@if ($seconds > 0) style="--marquee-duration: {{ $seconds }}s"@endif>
@if ($entries->isNotEmpty())
            <ul data-part="copy" class="flex shrink-0 items-center">
@foreach ($entries as $item)
                <li class="{{ $itemClass }}">
@if (filled($item['meta'] ?? null))
                    <span class="tabular-nums text-ink-muted" data-part="meta">{{ $item['meta'] }}</span>
@endif
@if (($href = \IspaTech\Element\Blade\Support::safeHref($item['href'] ?? null)) !== null)
                    <a href="{{ $href }}" class="{{ $linkClass }}">{{ $item['label'] }}</a>
@else
                    <span class="text-ink">{{ $item['label'] }}</span>
@endif
                </li>
@endforeach
            </ul>
@else
            <div data-part="copy" class="flex shrink-0 items-center {{ $slotItemClass }}">{{ $slot }}</div>
@endif
        </div>
    </div>
    <button type="button" class="flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden" data-part="pause-button" aria-label="{{ $pause }}" title="{{ $pause }}" hidden x-bind:hidden="!looping" x-on:click="toggle()" x-bind:aria-label="paused ? $root.dataset.play : $root.dataset.pause" x-bind:title="paused ? $root.dataset.play : $root.dataset.pause">
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path x-show="paused" hidden d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /><path x-show="!paused" d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg>
    </button>
</div>
