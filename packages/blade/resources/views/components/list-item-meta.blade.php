{{--
  What it does: Title and description of a list item, with an optional avatar before them.
  How to use it: props title, description; slots avatar, title, description.
  Footprint: fluid.
  Vue twin: i-list-item-meta.
--}}
@props([
    'title' => '',
    'description' => '',
])
<div {{ $attributes->class('i-list-item-meta flex items-start gap-4') }}>
    @isset($avatar)
        <div class="shrink-0" data-part="avatar">{{ $avatar }}</div>
    @endisset
    <div class="min-w-0 flex-1">
        @if (filled((string) $title))
            <div class="text-base font-semibold text-ink" data-part="title">{{ $title }}</div>
        @endif
        @if (filled((string) $description))
            <div class="text-sm text-ink-muted" data-part="description">{{ $description }}</div>
        @endif
    </div>
</div>
