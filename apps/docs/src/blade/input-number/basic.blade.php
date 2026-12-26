{{-- The price field has no `formatter` and `parser` here: they are functions, and the Blade twin does not take them. --}}
<div class="max-w-xl space-y-6 p-6" x-data="{ quantity: 3 }">
    <section class="space-y-2" aria-labelledby="number-basic">
        <h2 id="number-basic" class="text-sm font-semibold">Limits and step</h2>
        <x-ispa::input-number name="quantity" :model-value="3" :min="1" :max="10" aria-label="Quantity" data-testid="quantity" x-model="quantity" />
        <p class="text-sm text-ink-muted" data-testid="quantity-value" x-text="`Quantity: ${quantity}`">Quantity: 3</p>
    </section>

    <section class="space-y-2" aria-labelledby="number-format">
        <h2 id="number-format" class="text-sm font-semibold">Precision and addon</h2>
        <x-ispa::input-number name="ratio" :model-value="0.5" :min="0" :max="1" :step="0.05" :precision="2" aria-label="Ratio" data-testid="ratio" />
        <x-ispa::input-number name="price" :model-value="1250000" :min="0" :step="1000" addon-after="USD" class="w-48" aria-label="Price" />
        <x-ispa::input-number name="weight" :model-value="12" addon-after="kg" class="w-36" aria-label="Weight" />
    </section>

    <section class="space-y-2" aria-labelledby="number-states">
        <h2 id="number-states" class="text-sm font-semibold">States</h2>
        <x-ispa::input-number :model-value="5" disabled aria-label="Disabled" />
        <x-ispa::input-number :model-value="99" status="error" aria-label="With an error" />
    </section>

    <section class="space-y-2" aria-labelledby="number-sizes">
        <h2 id="number-sizes" class="text-sm font-semibold">Sizes</h2>
        <div class="flex flex-wrap items-center gap-2">
            @foreach (['xs', 'sm', 'base', 'md', 'lg'] as $size)
                <x-ispa::input-number :model-value="1" :size="$size" :aria-label="'Size '.$size" :data-size-example="$size" />
            @endforeach
        </div>
    </section>
</div>
