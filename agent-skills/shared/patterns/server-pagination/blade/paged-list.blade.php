{{--
    One page of records with links to the others. In the controller:
    $people = Person::query()->orderBy('id')->paginate(10);
    <x-paged-list :rows="$people->items()" :total="$people->total()" :page="$people->currentPage()" :per-page="$people->perPage()" />
--}}
@props(['rows', 'total', 'page' => 1, 'perPage' => 10])
<section {{ $attributes->class('flex flex-col gap-3') }}>
    @if (count($rows))
        <ul class="divide-y divide-border">
            @foreach ($rows as $row)
                <li class="flex flex-wrap justify-between gap-2 py-2">
                    <span class="min-w-0 wrap-break-word">{{ data_get($row, 'name') }}</span>
                    <span class="min-w-0 wrap-break-word text-ink-muted">{{ data_get($row, 'email') }}</span>
                </li>
            @endforeach
        </ul>
    @elseif ($total)
        {{-- The page is past the end, for instance after a delete. --}}
        <x-ispa::empty description="This page has no records.">
            <x-slot:action><x-ispa::button href="?page=1">Go to the first page</x-ispa::button></x-slot:action>
        </x-ispa::empty>
    @else
        <x-ispa::empty description="No people yet." />
    @endif
    @if ($total > $perPage)
        <x-ispa::pagination :model-value="$page" :page-size="$perPage" :total="$total" :show-size-changer="false" />
    @endif
    <p class="text-sm text-ink-muted">{{ $total }} people, page {{ $page }}</p>
</section>
