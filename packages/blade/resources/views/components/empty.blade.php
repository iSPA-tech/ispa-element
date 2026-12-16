{{--
  What it does: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
  How to use it: props icon, title, description, simple; slots action. `icon` is a name from `config('ispa-element.icons')`.
  Footprint: 100px image area (40px simple), 8px gap and a 22px title: 130px high with a title only (70px simple), no vertical padding (the old admin empty state).
  Vue twin: i-empty.
--}}
@props([
    'icon' => 'inbox-outline',
    'title' => '',
    'description' => '',
    'simple' => false,
])
@php
    $path = \IspaTech\Element\Blade\Support::icon((string) $icon);
@endphp
<div {{ $attributes->class('i-empty mx-2 flex flex-col items-center text-center expressive:animate-pop-in expressive:[animation-duration:240ms]') }}>
    {{-- The ring keeps an edge where the sunken surface equals the page background (dark theme). --}}
    <div @class(['mb-2 grid place-items-center', $simple ? 'h-10' : 'h-[100px]']) data-part="image">
        <span @class(['grid place-items-center rounded-full bg-surface-sunken text-ink-faint inset-ring inset-ring-border', $simple ? 'size-10' : 'size-12'])>
            @if ($path)
                <svg class="cms-icon" width="{{ $simple ? 20 : 24 }}" height="{{ $simple ? 20 : 24 }}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{{ $path }}" /></svg>
            @endif
        </span>
    </div>
    <p class="text-sm leading-[22px] font-medium text-ink" data-part="title">{{ $title ?: __('ispa-element::element.empty.title') }}</p>
    @if (filled($description))
        <p class="max-w-prose text-sm leading-[22px] text-ink-muted" data-part="description">{{ $description }}</p>
    @endif
    @isset($action)
        <div class="mt-4" data-part="action">{{ $action }}</div>
    @endisset
</div>
