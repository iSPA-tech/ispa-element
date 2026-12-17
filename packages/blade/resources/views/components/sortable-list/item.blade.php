{{--
  What it does: One row of a sortable list: a handle button and the content.
  How to use it: props value (required, the key written into the hidden input), label (the text announced and in the name of the handle; the value when empty);
  slot default (the content). Put it inside `<x-ispa::sortable-list>`, which gives it `name` and `disabled`.
  Footprint: fluid, one row, 44px high at least.
  Vue twin: the rows of i-sortable-list (its `item` slot).
--}}
@aware(['name' => '', 'disabled' => false])
@props([
    'value' => '',
    'label' => '',
])
@php
    $text = (string) ($label !== '' ? $label : $value);
    $handle = str_replace('{label}', $text, __('ispa-element::element.sortable_list.move'));
    $off = filter_var($disabled, FILTER_VALIDATE_BOOLEAN);
@endphp
<li {{ $attributes->class('relative flex items-center gap-2 rounded-lg bg-surface p-1 pe-3 text-sm text-ink inset-ring inset-ring-border transition-[translate] duration-fast ease-smooth motion-reduce:transition-none data-[dragging=true]:z-10 data-[dragging=true]:shadow-lg data-[dragging=true]:transition-none data-[held=true]:z-10 data-[held=true]:shadow-lg data-[held=true]:inset-ring-2 data-[held=true]:inset-ring-primary') }} data-key="{{ $value }}" data-label="{{ $text }}">
    <button type="button" data-part="handle" class="inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-primary-soft aria-pressed:text-primary-ink" aria-label="{{ $handle }}" aria-describedby="__ISPA_SORTABLE_HELP__" aria-pressed="false" @if ($off) disabled @endif>
        <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M7 4.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 5.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm-1.5 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16 4.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM14.5 11.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16 15.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" /></svg>
    </button>
    <div class="min-w-0 flex-1" data-part="content">{{ $slot->isEmpty() ? $text : $slot }}</div>
@if ((string) $name !== '')
    <input type="hidden" name="{{ $name }}[]" value="{{ $value }}">
@endif
</li>
