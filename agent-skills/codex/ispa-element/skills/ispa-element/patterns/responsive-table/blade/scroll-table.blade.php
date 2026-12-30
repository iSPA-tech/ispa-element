{{--
    A table that keeps its columns on a phone: it scrolls sideways and the action stays in view.
    <x-scroll-table :rows="$people" :edit="fn ($person) => route('people.edit', $person)" />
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
    $cells = [
        // `Blade::render` escapes what stands in braces; the result is markup, so it is handed over as such.
        'edit' => fn ($row) => new \Illuminate\Support\HtmlString(\Illuminate\Support\Facades\Blade::render(
            '<x-ispa::button :href="$href" :aria-label="$label">Edit</x-ispa::button>',
            ['href' => $edit($row), 'label' => 'Edit '.data_get($row, 'name')],
        )),
    ];
@endphp
<section aria-label="People, all columns" {{ $attributes }}>
    {{-- The scroll padding is the width of the fixed column: without it a header that takes the focus can stop behind that column. --}}
    <x-ispa::table class="**:data-[part=scroll]:scroll-pe-21" :columns="$columns" :data-source="$rows" :cells="$cells" row-key="id" size="middle" :pagination="false" :scroll="['x' => 734]" />
</section>
