{{--
  What it does: A bar pinned to the bottom of the window that offers the next step for unsaved changes or for the rows that are selected.
  How to use it: props open (modelValue is its Vue name), variant (unsaved or bulk), count, message; slots default (replaces the message) and actions (the page's own buttons). The bar is written hidden and inert unless `open` is set; the page opens, closes or updates it with $dispatch('ispa-action-bar', { open: true, count: 3 }). Add bottom padding to the page while it is open.
  Footprint: fluid, its content; fixed to the bottom of the window, never in the page flow.
  Vue twin: i-action-bar.
--}}
@props([
    'open' => false,
    'modelValue' => false,
    'variant' => 'unsaved',
    'count' => 0,
    'message' => '',
])
@php
    $shown = $open || $modelValue === true;
    $kind = $variant === 'bulk' ? 'bulk' : 'unsaved';
    $n = is_numeric($count) ? (int) $count : 0;
    $selected = __('ispa-element::element.action_bar.selected');
    $text = $message !== '' ? $message : ($kind === 'bulk' ? str_replace('{n}', (string) $n, $selected) : __('ispa-element::element.action_bar.unsaved'));
    $config = \IspaTech\Element\Blade\Js::from(['variant' => $kind]);
@endphp
<div {{ $attributes->class('i-action-bar fixed inset-x-4 bottom-4 z-1000 mx-auto max-w-2xl pb-[env(safe-area-inset-bottom)] expressive:animate-pop-in') }} @unless ($shown) hidden inert @endunless data-variant="{{ $kind }}" @if ($message !== '' || $slot->isNotEmpty()) data-own-message @endif data-selected-label="{{ $selected }}" x-data="ispaActionBar({{ $config }})" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:ispa-action-bar.window' => 'update($event.detail)']) }}>
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border-strong">
        <p class="m-0 min-w-0 flex-1 font-medium" role="status" aria-live="polite" data-part="message">{{ $slot->isEmpty() ? $text : $slot }}</p>
@isset($actions)
        <div class="flex shrink-0 flex-wrap items-center gap-2" data-part="actions">{{ $actions }}</div>
@endisset
    </div>
</div>
