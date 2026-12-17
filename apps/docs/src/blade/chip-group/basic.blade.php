@php
    $place = [
        ['value' => 'church', 'label' => 'Nhà thờ', 'count' => 12],
        ['value' => 'shrine', 'label' => 'Đài Đức Mẹ', 'count' => 4],
        ['value' => 'chapel', 'label' => 'Nhà nguyện'],
        ['value' => 'cathedral', 'label' => 'Nhà thờ chính tòa', 'disabled' => true],
    ];
    $order = [['value' => 'near', 'label' => 'Gần tôi'], ['value' => 'name', 'label' => 'Tên A-Z']];
    $bar = array_map(fn ($i) => ['value' => $i, 'label' => 'Giáo hạt '.($i + 1)], range(0, 9));
@endphp
<div class="max-w-xl space-y-6 p-6">
    <form method="get" action="/search" class="space-y-4" x-data x-on:submit.prevent>
        <x-ispa::chip-group name="type" label="Loại địa điểm" :multiple="true" :value="['church']" :options="$place" />
        <x-ispa::chip-group name="sort" label="Sắp xếp" size="sm" value="near" :options="$order" />
        <button type="submit" class="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Lọc</button>
    </form>
    <x-ispa::chip-group label="Giáo hạt" :hide-label="true" :wrap="false" :options="$bar" :value="0" />
</div>
