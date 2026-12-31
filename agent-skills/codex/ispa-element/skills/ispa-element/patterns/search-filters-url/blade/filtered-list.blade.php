{{--
    Search and filters as a GET form: the address holds them, so reload, sharing and Back give the same list. No script is needed.
    In the controller:
    $q = $request->string('q')->trim()->value();
    $status = in_array($request->query('status'), ['active', 'invited', 'blocked'], true) ? $request->query('status') : '';
    $people = Person::query()->when($q !== '', fn ($query) => $query->whereLike('name', "%{$q}%"))
        ->when($status !== '', fn ($query) => $query->where('status', $status))->limit(50)->get();
    <x-filtered-list :action="route('people.index')" :rows="$people" :q="$q" :status="$status" />
--}}
@props(['action', 'rows', 'q' => '', 'status' => ''])
<section {{ $attributes->class('flex flex-col gap-3') }}>
    <form role="search" action="{{ $action }}" method="get" class="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label class="flex flex-1 flex-col gap-1 text-sm">Name<x-ispa::input name="q" :model-value="$q" /></label>
        <label class="flex flex-col gap-1 text-sm sm:w-44">
            Status
            <select name="status" class="h-8 rounded-md border border-border-control bg-surface px-2 text-sm text-ink">
                @foreach (['' => 'Any status', 'active' => 'Active', 'invited' => 'Invited', 'blocked' => 'Blocked'] as $value => $label)
                    <option value="{{ $value }}" @selected($status === $value)>{{ $label }}</option>
                @endforeach
            </select>
        </label>
        <div class="flex gap-2">
            <x-ispa::button native-type="submit" variant="primary">Search</x-ispa::button>
            <x-ispa::button :href="$action">Clear</x-ispa::button>
        </div>
    </form>
    <p class="text-sm text-ink-muted">{{ count($rows) }} found</p>
    @if (count($rows))
        <ul class="divide-y divide-border">
            @foreach ($rows as $row)
                <li class="flex justify-between gap-2 py-2">
                    <span class="min-w-0 wrap-break-word">{{ data_get($row, 'name') }}</span>
                    <span class="text-ink-muted">{{ data_get($row, 'status') }}</span>
                </li>
            @endforeach
        </ul>
    @else
        <x-ispa::empty description="Nothing matches these filters." />
    @endif
</section>
