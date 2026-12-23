{{--
  What it does: Vertical list of records, with lines between them.
  How to use it: props item-layout, split; slots default (`<x-ispa::list-item>`s, usually from a `@foreach`), empty.
  With no records and no content the list shows its empty text.
  Footprint: fluid.
  Vue twin: i-list. The Vue `data-source` prop and `renderItem` slot are a `@foreach` here.
--}}
@props([
    'itemLayout' => 'horizontal',
    'split' => true,
])
@if ($slot->isEmpty() && ! isset($empty))
    <div {{ $attributes->class('i-list px-3 py-8 text-center text-sm text-ink-faint') }} data-part="empty">{{ __('ispa-element::element.list.empty') }}</div>
@elseif ($slot->isEmpty())
    <div {{ $attributes->class('i-list px-3 py-8 text-center text-sm text-ink-faint') }} data-part="empty">{{ $empty }}</div>
@else
    <ul role="list" {{ $attributes->class('i-list group/list m-0 list-none p-0') }} @if ($split) data-split="true" @endif data-layout="{{ $itemLayout === 'vertical' ? 'vertical' : 'horizontal' }}">
        {{ $slot }}
    </ul>
@endif
