{{-- The page and the size come from the address, so limit the page to the last one before the query runs. --}}
@php
    $total = 95;
    $size = max(1, request()->integer('per_page', 10));
    $page = min(max(1, request()->integer('page', 5)), max(1, (int) ceil($total / $size)));
@endphp
<div class="space-y-6 p-6">
    <p class="text-sm text-ink-muted">A new page size goes to page 1. `keep-on-resize` keeps the first item on screen instead, or the number of the page while that page exists.</p>
    @foreach ([null => 'Goes to page 1', 'item' => 'Keeps the first item', 'page' => 'Keeps the page'] as $keep => $title)
        <section class="space-y-2" aria-label="{{ $title }}" data-keep="{{ $keep ?: 'first' }}">
            <h2 class="text-sm font-semibold">{{ $title }}</h2>
            <x-ispa::pagination :model-value="$page" :page-size="$size" :total="$total" :keep-on-resize="$keep ?: null" :aria-label="$title" />
        </section>
    @endforeach
</div>
