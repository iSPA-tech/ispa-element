<div class="max-w-xl space-y-6 p-6" x-data="{ quantity: 2 }">
    <section class="space-y-2" aria-labelledby="stepper-basic">
        <h2 id="stepper-basic" class="text-sm font-semibold">Quantity</h2>
        <x-ispa::input-number name="quantity" look="stepper" :model-value="2" :min="1" :max="3" :precision="0" aria-label="Quantity" data-testid="quantity" x-model="quantity" />
        <p class="text-sm text-ink-muted" data-testid="quantity-value" x-text="`Quantity: ${quantity}`">Quantity: 2</p>
    </section>

    <section class="space-y-2" aria-labelledby="stepper-sizes">
        <h2 id="stepper-sizes" class="text-sm font-semibold">Full width, large</h2>
        <div class="w-full" data-testid="column">
            <x-ispa::input-number look="stepper" size="lg" :model-value="1" :min="0" class="w-full" aria-label="Full width" data-testid="wide" />
        </div>
        <div class="flex flex-wrap items-center gap-2">
            @foreach (['sm', 'base', 'lg'] as $size)
                <x-ispa::input-number look="stepper" :model-value="1" :size="$size" :aria-label="'Size '.$size" :data-size-example="$size" />
            @endforeach
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="stepper-states">
        <h2 id="stepper-states" class="text-sm font-semibold">States</h2>
        <x-ispa::input-number look="stepper" :model-value="5" disabled aria-label="Disabled" />
        <x-ispa::input-number look="stepper" :model-value="2" :controls="false" aria-label="No buttons" />
    </section>
</div>
