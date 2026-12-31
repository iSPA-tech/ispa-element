{{--
    A list that the server drew: failed, empty or ready. There is no loading state in a full page request.
    In the controller, catch what can fail and say so instead of showing an empty list:
    try { $people = $directory->all(); $failed = false; } catch (DirectoryUnavailable) { $people = []; $failed = true; }
    <x-record-list :rows="$people" :failed="$failed" />
--}}
@props(['rows', 'failed' => false, 'retry' => null])
<section {{ $attributes->class('flex flex-col gap-3') }}>
    @if ($failed)
        <x-ispa::alert variant="danger" message="The list did not load.">
            <x-slot:action><x-ispa::button :href="$retry ?? request()->fullUrl()">Retry</x-ispa::button></x-slot:action>
        </x-ispa::alert>
    @elseif (! count($rows))
        <x-ispa::empty description="No people yet." />
    @else
        <ul class="divide-y divide-border">
            @foreach ($rows as $row)
                <li class="py-2 wrap-break-word">{{ data_get($row, 'name') }}</li>
            @endforeach
        </ul>
    @endif
</section>
