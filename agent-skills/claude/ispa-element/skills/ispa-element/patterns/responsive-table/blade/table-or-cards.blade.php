{{--
    The same records as a table on a wide screen and as a list of cards on a phone.
    <x-table-or-cards :rows="$people" :edit="fn ($person) => route('people.edit', $person)" />
--}}
@props(['rows', 'edit'])
@php
    // What stands beside the name, in the table and on the card. A field that is added here is in both.
    $fields = [['title' => 'Email', 'dataIndex' => 'email'], ['title' => 'Joined', 'dataIndex' => 'joined']];
    $columns = [['title' => 'Name', 'dataIndex' => 'name'], ...$fields, ['title' => 'Status', 'key' => 'status'], ['title' => 'Edit', 'key' => 'edit', 'align' => 'right']];
    // `Blade::render` escapes what stands in braces; the result is markup, so it is handed over as such.
    $draw = fn (string $blade, array $data) => new \Illuminate\Support\HtmlString(\Illuminate\Support\Facades\Blade::render($blade, $data));
    $cells = [
        'status' => fn ($row) => $draw('<x-ispa::tag>{{ $status }}</x-ispa::tag>', ['status' => data_get($row, 'status')]),
        'edit' => fn ($row) => $draw('<x-ispa::button :href="$href" :aria-label="$label">Edit</x-ispa::button>', ['href' => $edit($row), 'label' => 'Edit '.data_get($row, 'name')]),
    ];
@endphp
<section aria-label="People" {{ $attributes }}>
    {{-- Both are in the page and `display: none` hides one from everybody, so nothing is read twice and the server need not know the width. --}}
    <x-ispa::table class="max-md:hidden" :columns="$columns" :data-source="$rows" :cells="$cells" row-key="id" size="middle" :pagination="false" />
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
