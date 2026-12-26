@php
    $places = [
        ['id' => 1, 'name' => 'France', 'children' => [['id' => 11, 'name' => 'Lyon'], ['id' => 12, 'name' => 'Nice', 'disabled' => true], ['id' => 13, 'name' => 'Paris']]],
        ['id' => 2, 'name' => 'Japan', 'children' => [['id' => 21, 'name' => 'Kyoto'], ['id' => 22, 'name' => 'Osaka']]],
        ['id' => 3, 'name' => 'Singapore'],
    ];
    $names = ['label' => 'name', 'value' => 'id'];
    $sizes = ['xs', 'sm', 'base', 'md', 'lg'];
@endphp
{{-- Without JavaScript each cascader is a native select of the paths; Alpine swaps it for the multi-column field. `change` carries { value, labels } in detail. --}}
<div class="max-w-xl space-y-6 p-6" x-data="{ city: [2, 22], searched: [], many: [] }">
    <section class="space-y-2" aria-labelledby="cas-single">
        <h2 id="cas-single" class="text-sm font-semibold">One path, a branch can be chosen too</h2>
        <x-ispa::cascader name="city" :value="[2, 22]" :options="$places" :field-names="$names" change-on-select placeholder="Choose an area" aria-label="Area" class="w-64" data-testid="city" @change="city = $event.detail.value ?? []" />
        <p class="text-sm text-ink-muted" data-testid="city-value" x-text="'Area: ' + city.join(' > ')">Area: 2 &gt; 22</p>
    </section>

    <section class="space-y-2" aria-labelledby="cas-search">
        <h2 id="cas-search" class="text-sm font-semibold">With search</h2>
        <x-ispa::cascader name="searched" :options="$places" :field-names="$names" show-search placeholder="Search for an area" aria-label="Search area" class="w-64" data-testid="search" @change="searched = $event.detail.value ?? []" />
        <p class="text-sm text-ink-muted" data-testid="search-value" x-text="'Found: ' + searched.join(' > ')">Found: </p>
    </section>

    <section class="space-y-2" aria-labelledby="cas-multi">
        <h2 id="cas-multi" class="text-sm font-semibold">Several paths</h2>
        <x-ispa::cascader name="many" multiple :options="$places" :field-names="$names" placeholder="Choose several" aria-label="Areas" class="w-80" data-testid="many" @change="many = $event.detail.value" />
        <p class="text-sm text-ink-muted" data-testid="many-value" x-text="'Areas: ' + many.map((p) => p.join('>')).join(' | ')">Areas: </p>
    </section>

    <section class="space-y-2" aria-labelledby="cas-states">
        <h2 id="cas-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::cascader :value="[3]" :options="$places" :field-names="$names" disabled aria-label="Disabled" class="w-40" />
            <x-ispa::cascader :options="$places" :field-names="$names" status="error" placeholder="With an error" aria-label="With an error" class="w-40" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="cas-sizes">
        <h2 id="cas-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
        @foreach ($sizes as $size)
            <div class="flex items-center gap-2" data-row="{{ $size }}">
                <x-ispa::cascader :value="[3]" :options="$places" :field-names="$names" :size="$size" aria-label="Cascader {{ $size }}" class="w-36" />
                <x-ispa::input :value="$size" :size="$size" aria-label="Input {{ $size }}" class="w-28" />
                <x-ispa::button :size="$size">Save</x-ispa::button>
            </div>
        @endforeach
    </section>
</div>
