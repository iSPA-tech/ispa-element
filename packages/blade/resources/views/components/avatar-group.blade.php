{{--
  What it does: A row of overlapping avatars for the people on a task, a team or a thread, with one "+N" chip for the rest.
  How to use it: props items, max, size, label; slots default (`<x-ispa::avatar>` elements, drawn as they are, with no limit and no chip). Each item is `['name' => ..., 'src' => ...]`.
  Footprint: fluid, the height of the chosen avatar size.
  Vue twin: i-avatar-group.
--}}
@props([
    'items' => [],
    'max' => 4,
    'size' => 'default',
    'label' => '',
])
@php
    $people = collect(is_array($items) ? $items : [])
        ->filter(fn ($item) => is_array($item) && isset($item['name']) && is_string($item['name']))
        ->values();
    $limit = is_numeric($max) ? max(0, (int) $max) : 4;
    $shown = $people->take($limit);
    $hidden = $people->slice($limit);
    $names = $hidden->pluck('name')->implode(', ');
    $moreName = str_replace(['{count}', '{names}'], [(string) $hidden->count(), $names], __('ispa-element::element.avatar_group.more'));
    $groupName = $label !== '' ? (string) $label : __('ispa-element::element.avatar_group.label');
@endphp
<div {{ $attributes->class('i-avatar-group inline-flex items-center -space-x-2 *:ring-2 *:ring-surface') }} role="group" aria-label="{{ $groupName }}">
@foreach ($shown as $person)
    <x-ispa::avatar :src="(string) ($person['src'] ?? '')" :alt="$person['name']" :size="$size" />
@endforeach
@if ($hidden->isNotEmpty())
    <x-ispa::avatar :alt="$moreName" :size="$size" title="{{ $names }}" data-part="more">+{{ $hidden->count() }}</x-ispa::avatar>
@endif
{{ $slot }}
</div>
