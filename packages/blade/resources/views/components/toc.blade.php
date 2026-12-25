{{--
  What it does: A table of contents for a long page, real links to its headings with the one being read marked as you scroll.
  How to use it: props items (a list of ['id' => ..., 'label' => ..., 'level' => 2 or 3]), title, modelValue (kept for the Vue twin; the script marks the active link itself), layout (list or chips), sticky (chips only). Without JavaScript the list is plain links, always shown. Make it stick with class="sticky top-4".
  Footprint: fluid, one line for each item.
  Vue twin: i-toc.
--}}
@props([
    'items' => [],
    'title' => '',
    'modelValue' => null,
    'layout' => 'list',
    'sticky' => false,
])
@php
    $list = array_values(array_filter(\IspaTech\Element\Blade\Support::rows($items), fn ($item) => isset($item['id'], $item['label']) && is_string($item['id'])));
    $name = $title !== '' ? $title : __('ispa-element::element.toc.title');
    $listId = \IspaTech\Element\Blade\Support::id('toc');
    $chips = $layout === 'chips';
@endphp
@if ($list !== [])
<nav {{ $attributes->class(['i-toc text-sm', 'sticky top-0 z-10 border-b border-border bg-surface py-2' => $chips && $sticky]) }} aria-label="{{ $name }}" @if ($chips) data-layout="chips" @endif x-data="ispaToc()">
@if ($chips)
    <div data-part="list" class="relative overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ol class="m-0 flex list-none gap-2 p-0">
@foreach ($list as $item)
            <li class="shrink-0"><a href="#{{ $item['id'] }}" data-part="link" data-id="{{ $item['id'] }}" class="inline-flex items-center rounded-full px-3 py-1.5 whitespace-nowrap text-ink-muted inset-ring inset-ring-border hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus aria-[current=location]:bg-primary-soft aria-[current=location]:font-medium aria-[current=location]:text-primary-ink aria-[current=location]:inset-ring-primary transition-none expressive:transition-colors expressive:duration-fast" x-on:click="go($event, @js($item['id']))" x-bind:aria-current="active === @js($item['id']) ? 'location' : null">{{ $item['label'] }}</a></li>
@endforeach
        </ol>
    </div>
@else
    <button type="button" class="flex w-full items-center justify-between rounded-md px-3 py-2 font-medium text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:hidden" aria-expanded="false" aria-controls="{{ $listId }}" data-part="toggle" x-on:click="toggle()" x-bind:aria-expanded="open" x-bind:hidden="false" hidden>{{ __('ispa-element::element.toc.toggle') }}<svg class="size-4 transition-transform" x-bind:class="open ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg></button>
    <div id="{{ $listId }}" data-part="list" class="mt-3 lg:mt-0" x-bind:class="open ? '' : 'max-lg:hidden'">
        <p class="mb-2 hidden font-semibold text-ink lg:block" data-part="title">{{ $name }}</p>
        <ol class="m-0 list-none border-l border-border p-0">
@foreach ($list as $item)
            <li><a href="#{{ $item['id'] }}" data-part="link" data-id="{{ $item['id'] }}" class="-ml-px block border-l-2 border-transparent py-1 {{ ($item['level'] ?? 2) == 3 ? 'pl-6' : 'pl-3' }} text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=location]:border-primary aria-[current=location]:font-medium aria-[current=location]:text-ink expressive:transition-colors expressive:duration-fast" x-on:click="go($event, @js($item['id']))" x-bind:aria-current="active === @js($item['id']) ? 'location' : null">{{ $item['label'] }}</a></li>
@endforeach
        </ol>
    </div>
@endif
</nav>
@endif
