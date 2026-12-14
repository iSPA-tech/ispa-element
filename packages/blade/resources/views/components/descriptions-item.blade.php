{{--
  What it does: One label and value pair of a descriptions list.
  How to use it: props label, span; slots default, label. Put it inside `<x-ispa::descriptions>`.
  Footprint: fluid.
  Vue twin: i-descriptions-item.
--}}
@props([
    'label' => '',
    'span' => 1,
])
@php
    $span = max(1, min(6, (int) $span));
    // The pair takes `span` columns from the screen width where the list has that many; narrower, it takes the row.
    $spans = [
        1 => '',
        2 => 'col-span-full sm:col-span-2',
        3 => 'col-span-full md:col-span-3',
        4 => 'col-span-full lg:col-span-4',
        5 => 'col-span-full xl:col-span-5',
        6 => 'col-span-full 2xl:col-span-6',
    ];
    $hasLabel = filled((string) $label);
@endphp
<div {{ $attributes->class([
    'i-descriptions-item flex min-w-0',
    $spans[$span],
    'pb-4 group-data-[size=middle]/descriptions:pb-3 group-data-[size=small]/descriptions:pb-2',
    'group-data-bordered/descriptions:bg-surface group-data-bordered/descriptions:pb-0',
]) }}>
    @if ($hasLabel)
        <dt class="shrink-0 text-ink after:relative after:ms-0.5 after:me-2 after:content-[':'] group-data-bordered/descriptions:basis-36 group-data-bordered/descriptions:max-w-[40%] group-data-bordered/descriptions:bg-surface-sunken group-data-bordered/descriptions:px-6 group-data-bordered/descriptions:py-4 group-data-bordered/descriptions:after:content-none group-data-[size=middle]/descriptions:group-data-bordered/descriptions:py-3 group-data-[size=small]/descriptions:group-data-bordered/descriptions:px-4 group-data-[size=small]/descriptions:group-data-bordered/descriptions:py-2" data-part="label">{{ $label }}</dt>
    @endif
    <dd class="m-0 min-w-0 flex-1 break-words group-data-bordered/descriptions:px-6 group-data-bordered/descriptions:py-4 group-data-[size=middle]/descriptions:group-data-bordered/descriptions:py-3 group-data-[size=small]/descriptions:group-data-bordered/descriptions:px-4 group-data-[size=small]/descriptions:group-data-bordered/descriptions:py-2" data-part="content">{{ $slot }}</dd>
</div>
