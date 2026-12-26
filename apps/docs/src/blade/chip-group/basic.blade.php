@php
    $place = [
        ['value' => 'church', 'label' => 'Church', 'count' => 12],
        ['value' => 'shrine', 'label' => 'Shrine', 'count' => 4],
        ['value' => 'chapel', 'label' => 'Chapel'],
        ['value' => 'cathedral', 'label' => 'Cathedral', 'disabled' => true],
    ];
    $order = [['value' => 'near', 'label' => 'Near me'], ['value' => 'name', 'label' => 'Name A-Z']];
    $bar = array_map(fn ($i) => ['value' => $i, 'label' => 'Deanery '.($i + 1)], range(0, 9));
@endphp
<div class="max-w-xl space-y-6 p-6">
    <form method="get" action="/search" class="space-y-4" x-data x-on:submit.prevent>
        <x-ispa::chip-group name="type" label="Type of place" :multiple="true" :value="['church']" :options="$place" />
        <x-ispa::chip-group name="sort" label="Sort by" size="sm" value="near" :options="$order" />
        <button type="submit" class="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Filter</button>
    </form>
    <x-ispa::chip-group label="Deanery" :hide-label="true" :wrap="false" :options="$bar" :value="0" />
</div>
