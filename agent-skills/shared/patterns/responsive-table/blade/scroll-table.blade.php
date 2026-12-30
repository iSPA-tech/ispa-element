{{--
    A table that keeps its columns on a phone: it scrolls sideways and the action stays in view.
    <x-scroll-table :rows="$people" :edit="fn ($person) => route('people.edit', $person)" />
    `@ispaCell` needs the Blade package from 2026.12.25; before, the `cells` prop takes a function for each column.
--}}
@props(['rows', 'edit'])
@php
    // Every column has a width: a fixed column sets the table layout to fixed. `scroll.x` is their sum.
    $columns = [
        ['title' => 'Name', 'dataIndex' => 'name', 'width' => 180],
        ['title' => 'Email', 'dataIndex' => 'email', 'width' => 230],
        ['title' => 'Status', 'dataIndex' => 'status', 'width' => 110],
        ['title' => 'Joined', 'dataIndex' => 'joined', 'width' => 130, 'sorter' => true],
        ['title' => 'Edit', 'key' => 'edit', 'width' => 84, 'fixed' => 'right'],
    ];
@endphp
<section aria-label="People, all columns" {{ $attributes }}>
    {{-- The scroll padding is the width of the fixed column: without it a header that takes the focus can stop behind that column. --}}
    <x-ispa::table class="**:data-[part=scroll]:scroll-pe-21" :columns="$columns" :data-source="$rows" row-key="id" size="middle" :pagination="false" :scroll="['x' => 734]">
        @ispaCell('edit')
            <x-ispa::button :href="$edit($record)" :aria-label="'Edit '.data_get($record, 'name')">Edit</x-ispa::button>
        @endIspaCell
    </x-ispa::table>
</section>
