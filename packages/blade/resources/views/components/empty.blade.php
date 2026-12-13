{{--
  What it does: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
  How to use it: props icon, title, description; slots action. `icon` is a name from `config('ispa-element.icons')`.
  Footprint: 100px image area, 8px gap and a 22px title, 130px high with a title only, no vertical padding (Ant Design Vue 4 empty).
  Vue twin: i-empty.
--}}
@props([
    'icon' => 'inbox-outline',
    'title' => '',
    'description' => '',
])
@php
    $path = \IspaTech\Element\Blade\Support::icon((string) $icon);
@endphp
<div {{ $attributes->class('i-empty mx-2 flex flex-col items-center text-center') }}>
    {{-- The ring keeps an edge where the sunken surface equals the page background (dark theme). --}}
    <div class="mb-2 grid h-[100px] place-items-center" data-part="image">
        <span class="grid size-12 place-items-center rounded-full bg-surface-sunken text-ink-faint inset-ring inset-ring-border">
            @if ($path)
                <svg class="cms-icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{{ $path }}" /></svg>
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
