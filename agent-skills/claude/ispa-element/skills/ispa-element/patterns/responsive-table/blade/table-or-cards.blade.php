{{--
    The same records as a table on a wide screen and as a list of cards on a phone.
    <x-table-or-cards :rows="$people" :edit="fn ($person) => route('people.edit', $person)" />
    `@ispaCell` needs the Blade package from 2026.12.25; before, the `cells` prop takes a function for each column.
--}}
@props(['rows', 'edit'])
@php
    // What stands beside the name, in the table and on the card. A field that is added here is in both.
    $fields = [['title' => 'Email', 'dataIndex' => 'email'], ['title' => 'Joined', 'dataIndex' => 'joined']];
    $columns = [['title' => 'Name', 'dataIndex' => 'name'], ...$fields, ['title' => 'Status', 'key' => 'status'], ['title' => 'Edit', 'key' => 'edit', 'align' => 'right']];
@endphp
<section aria-label="People" {{ $attributes }}>
    {{-- Both are in the page and `display: none` hides one from everybody, so nothing is read twice and the server need not know the width. --}}
    <x-ispa::table class="max-md:hidden" :columns="$columns" :data-source="$rows" row-key="id" size="middle" :pagination="false">
        @ispaCell('status')
            <x-ispa::tag>{{ data_get($record, 'status') }}</x-ispa::tag>
        @endIspaCell
        @ispaCell('edit')
            <x-ispa::button :href="$edit($record)" :aria-label="'Edit '.data_get($record, 'name')">Edit</x-ispa::button>
        @endIspaCell
    </x-ispa::table>
    @if (count($rows))
        <ul role="list" class="flex flex-col gap-3 md:hidden">
            @foreach ($rows as $row)
                <li class="rounded-lg border border-border bg-surface p-4">
                    <div class="flex items-start justify-between gap-2">
                        <p class="min-w-0 font-semibold wrap-anywhere">{{ data_get($row, 'name') }}</p>
                        <x-ispa::tag>{{ data_get($row, 'status') }}</x-ispa::tag>
                    </div>
                    <dl class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                        @foreach ($fields as $field)
                            <dt class="text-ink-muted">{{ $field['title'] }}</dt>
                            <dd class="wrap-anywhere">{{ data_get($row, $field['dataIndex']) }}</dd>
                        @endforeach
                    </dl>
                    <x-ispa::button block class="mt-3" size="lg" :href="$edit($row)" :aria-label="'Edit '.data_get($row, 'name')">Edit</x-ispa::button>
                </li>
            @endforeach
        </ul>
    @else
        <p class="py-8 text-center text-ink-muted md:hidden">No people yet.</p>
    @endif
</section>
