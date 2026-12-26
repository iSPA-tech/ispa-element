@php
    use Illuminate\Support\HtmlString;

    $deaneries = ['Northgate', 'Riverside', 'Eastside', 'Westfield'];
    $all = array_map(fn (int $i) => [
        'uuid' => 'p'.$i,
        'name' => 'Parish '.$i,
        'deanery' => $deaneries[($i - 1) % 4],
        'members' => 120 + ((($i - 1) * 37) % 400),
        'status' => ($i - 1) % 5 === 0 ? 'draft' : 'active',
    ], range(1, 23));
    $columns = [
        ['title' => 'Parish', 'dataIndex' => 'name', 'key' => 'name', 'width' => 180, 'fixed' => 'left'],
        ['title' => 'Deanery', 'dataIndex' => 'deanery', 'key' => 'deanery', 'width' => 160],
        ['title' => 'Members', 'dataIndex' => 'members', 'key' => 'members', 'width' => 120, 'align' => 'right', 'sorter' => true],
        ['title' => 'Status', 'dataIndex' => 'status', 'key' => 'status', 'width' => 120],
    ];
    // A cell closure takes the record and its position; a Blade slot cannot take arguments.
    $cells = ['status' => fn ($record) => new HtmlString(\Illuminate\Support\Facades\Blade::render(
        '<x-ispa::tag :color="$color">{{ $status }}</x-ispa::tag>',
        ['color' => $record['status'] === 'active' ? 'success' : 'default', 'status' => $record['status']],
    ))];
    // The server sorts: the order comes from the address, the table cuts the page from the rows.
    if (request('sort') === 'members') {
        usort($all, fn ($a, $b) => request('order') === 'descend' ? $b['members'] <=> $a['members'] : $a['members'] <=> $b['members']);
    }
@endphp
<div class="space-y-8 p-6">
    <section aria-labelledby="table-server">
        <h2 id="table-server" class="mb-3 text-sm font-semibold">Server pages, sort and selection</h2>
        <div x-data="{ chosen: 0 }" x-on:change="chosen = $el.querySelectorAll('[data-part=row-select]:checked').length">
            <x-ispa::table
                :columns="$columns"
                :data-source="$all"
                row-key="uuid"
                size="small"
                :scroll="['x' => 720]"
                :pagination="['pageSize' => 10]"
                :row-selection="true"
                :cells="$cells"
            />
            <p class="mt-2 text-sm text-ink-muted" data-testid="log">Page {{ request()->integer('page', 1) }}, sort {{ request('sort', 'none') }} {{ request('order', '') }}</p>
            <p class="text-sm text-ink-muted" data-testid="chosen" x-text="chosen + ' selected'">0 selected</p>
        </div>
    </section>

    <section aria-labelledby="table-empty">
        <h2 id="table-empty" class="mb-3 text-sm font-semibold">Empty, middle size</h2>
        <x-ispa::table :columns="array_slice($columns, 1)" :data-source="[]" row-key="uuid" size="middle" />
    </section>
</div>
