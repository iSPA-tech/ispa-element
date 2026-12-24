{{--
  What it does: Small pill label in a status colour, with an optional leading dot and an optional remove button.
  How to use it: props variant, size, dot, dismissible; slots default. The remove button dispatches a `dismiss`
  event that bubbles through the badge (`x-on:dismiss="..."` on the tag); the badge does not remove itself. A `click`
  listener on the tag is the browser's own and hears a click anywhere on the badge, so use `dismiss` for the button.
  Vue twin: i-badge.
--}}
@props([
    // Null: the 0.x `type` when it is given, else `default`.
    'variant' => null,
    'size' => 'md',
    'dot' => false,
    'dismissible' => false,
    // Deprecated 0.x names of `variant` and `dismissible`.
    'type' => null,
    'dismiss' => false,
])
@php
    $tones = [
        'default' => 'bg-surface border-border-strong text-ink',
        // Bordered, so it keeps an edge where the sunken surface equals the page background (dark theme).
        'secondary' => 'bg-surface-sunken border-border text-ink',
        'primary' => 'bg-primary-soft border-transparent text-primary-ink',
        'success' => 'bg-success-soft border-transparent text-success-ink',
        'warning' => 'bg-warning-soft border-transparent text-warning-ink',
        'danger' => 'bg-danger-soft border-transparent text-danger-ink',
        'info' => 'bg-info-soft border-transparent text-info-ink',
        // For a class of the page. `:where` has no specificity, so that class can also set the border.
        'none' => '[:where(&)]:border-transparent',
    ];
    $sizes = ['sm' => 'px-2 py-0 text-sm', 'md' => 'px-3 py-0.5 text-sm', 'lg' => 'px-4 py-1 text-base'];
    // The new prop wins; the 0.x alias applies while `variant` is not given. Unknown values render as default.
    $asked = $variant ?? $type ?? 'default';
    $size = isset($sizes[$size]) ? $size : 'md';
    $canDismiss = $dismissible || $dismiss;
@endphp
<span {{ $attributes->class([
    'i-badge relative inline-flex items-center rounded-full border font-medium',
    $tones[$asked] ?? $tones['default'],
    $sizes[$size],
    'pr-1' => $canDismiss,
    'pl-2.5' => $dot && $size === 'lg',
    'pl-2' => $dot && $size !== 'lg',
]) }}>
    @if ($dot)
        <svg class="-ml-0.5 mr-1.5 {{ $size === 'lg' ? 'size-2.5' : 'size-2' }}" fill="currentColor" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="3" /></svg>
    @endif
    {{ $slot }}
    @if ($canDismiss)
        {{-- after:-inset-1 widens the pointer target to 24px without changing the 16px drawing. --}}
        <button
            type="button"
            class="relative ml-0.5 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-current/15 after:absolute after:-inset-1"
            aria-label="{{ __('ispa-element::element.badge.remove') }}"
            x-data
            x-on:click="$dispatch('dismiss')"
        >
            <svg class="size-2" stroke="currentColor" fill="none" viewBox="0 0 8 8" aria-hidden="true"><path stroke-linecap="round" stroke-width="1.5" d="M1 1l6 6m0-6L1 7" /></svg>
        </button>
    @endif
</span>
