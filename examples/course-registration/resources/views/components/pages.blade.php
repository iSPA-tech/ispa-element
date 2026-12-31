{{-- The page numbers under a list. They keep the search and the filters of the address. --}}
@props(['rows'])
@if ($rows->hasPages())
    <x-ispa::pagination class="mt-4" :model-value="$rows->currentPage()" :page-size="$rows->perPage()" :total="$rows->total()" :show-size-changer="false" />
@endif
