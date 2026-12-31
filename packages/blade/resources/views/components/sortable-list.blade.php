{{--
  What it does: A list whose items the visitor reorders with a handle, from the keyboard or with a pointer, with each step announced to screen readers.
  How to use it: props name, disabled; slot default (`<x-ispa::sortable-list.item value="…" label="…">` children). With `name`, each item writes a hidden
  `name[]` input and the script moves the item itself, so a plain form post sends the new order. The root dispatches `ispa-sortable-list-change`
  (detail: from, to, order) once, on the drop. Keyboard: Space or Enter picks up and drops, arrows, Home and End move, Escape puts back, Tab drops.
  Deviations from the Vue twin: the items are child tags, not a `modelValue` array with `itemKey`, `itemLabel` and an `item` slot; the event is
  `ispa-sortable-list-change` instead of `update:modelValue` and `change`.
  Footprint: fluid, height one row for each item; nothing is added while an item is held or dragged.
  Vue twin: i-sortable-list.
--}}
@props([
    'name' => '',
    'disabled' => false,
])
@php
    $help = \IspaTech\Element\Blade\Support::id('sortable-list');
    $strings = [
        'picked' => __('ispa-element::element.sortable_list.picked'),
        'moved' => __('ispa-element::element.sortable_list.moved'),
        'dropped' => __('ispa-element::element.sortable_list.dropped'),
        'cancelled' => __('ispa-element::element.sortable_list.cancelled'),
    ];
    $config = \IspaTech\Element\Blade\Js::from($strings);
    // The items cannot see this id, so they write a token and the id replaces it here.
    $items = str_replace('__ISPA_SORTABLE_HELP__', $help, (string) $slot);
@endphp
<div {{ $attributes->class('i-sortable-list')->merge(['x-data' => "ispaSortableList({$config})"]) }}>
    <ul class="grid list-none gap-2 p-0" data-part="list" @if (filter_var($disabled, FILTER_VALIDATE_BOOLEAN)) data-disabled @endif>{!! $items !!}</ul>
    <span id="{{ $help }}" class="sr-only">{{ __('ispa-element::element.sortable_list.instructions') }}</span>
    <div class="sr-only" aria-live="assertive" aria-atomic="true" data-part="live"></div>
</div>
