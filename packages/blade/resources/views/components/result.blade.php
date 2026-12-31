{{--
  What it does: Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
  How to use it: props status, title, sub-title; slots default, icon, title, subTitle, extra.
  Footprint: fluid.
  Vue twin: i-result.
--}}
@props([
    'status' => 'info',
    'title' => '',
    'subTitle' => '',
])
@php
    // The HTTP codes have no illustration: 404 and 403 read as a warning, 500 as an error.
    $kinds = [
        'success' => ['icon' => 'success', 'tone' => 'text-success-mark'],
        'error' => ['icon' => 'danger', 'tone' => 'text-danger-mark'],
        '500' => ['icon' => 'danger', 'tone' => 'text-danger-mark'],
        'warning' => ['icon' => 'warning', 'tone' => 'text-warning-mark'],
        '404' => ['icon' => 'warning', 'tone' => 'text-warning-mark'],
        '403' => ['icon' => 'warning', 'tone' => 'text-warning-mark'],
        'info' => ['icon' => 'info', 'tone' => 'text-info-mark'],
    ];
    $kind = $kinds[(string) $status] ?? $kinds['info'];
@endphp
<div {{ $attributes->class('i-result flex flex-col items-center px-6 py-10 text-center') }}>
    <div class="mb-4 {{ $kind['tone'] }}" data-part="icon">
        @isset($icon)
            {{ $icon }}
        @else
            <svg class="size-16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::STATUS_ICONS[$kind['icon']] }}" /></svg>
        @endisset
    </div>
    @if (filled((string) $title))
        <h2 class="m-0 text-2xl font-semibold text-ink" data-part="title">{{ $title }}</h2>
    @endif
    @if (filled((string) $subTitle))
        <p class="mt-2 max-w-prose text-sm text-ink-muted" data-part="subtitle">{{ $subTitle }}</p>
    @endif
    @isset($extra)
        <div class="mt-6 flex flex-wrap justify-center gap-2" data-part="extra">{{ $extra }}</div>
    @endisset
    {{-- The ring keeps an edge where the sunken surface equals the page background (dark theme). --}}
    @if ($slot->isNotEmpty())
        <div class="mt-6 w-full max-w-2xl rounded-lg bg-surface-sunken p-4 text-left text-sm text-ink inset-ring inset-ring-border" data-part="content">{{ $slot }}</div>
    @endif
</div>
