<div class="max-w-xl space-y-6 p-6" x-data="{ opens: '08:30', clock: '15:00:00' }">
    <section class="space-y-2" aria-labelledby="tp-string">
        <h2 id="tp-string" class="text-sm font-semibold">A string with valueFormat</h2>
        <x-ispa::time-picker name="opens" model-value="08:30" format="HH:mm" value-format="HH:mm" x-model="opens" aria-label="Opens at" data-testid="opens" />
        <p class="text-sm text-ink-muted" data-testid="opens-value" x-text="'Opens: ' + (opens || '')">Opens: 08:30</p>
    </section>

    <section class="space-y-2" aria-labelledby="tp-12">
        <h2 id="tp-12" class="text-sm font-semibold">A 12 hour clock, in 15 minute steps</h2>
        <x-ispa::time-picker name="clock" model-value="15:00:00" use12-hours format="h:mm A" :minute-step="15" x-model="clock" aria-label="Clock" data-testid="clock" />
        <p class="text-sm text-ink-muted" data-testid="clock-value" x-text="'Clock: ' + (clock || '').slice(0, 5)">Clock: 15:00</p>
    </section>

    <section class="space-y-2" aria-labelledby="tp-states">
        <h2 id="tp-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::time-picker model-value="08:30:00" value-format="HH:mm:ss" disabled aria-label="Disabled" class="w-32" />
            <x-ispa::time-picker status="error" aria-label="With an error" class="w-32" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="tp-sizes">
        <h2 id="tp-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
        @foreach (['xs', 'sm', 'base', 'md', 'lg'] as $size)
            <div class="flex items-center gap-2" data-row="{{ $size }}">
                <x-ispa::time-picker :size="$size" aria-label="Time {{ $size }}" class="w-32" />
                <x-ispa::input :model-value="$size" :size="$size" aria-label="Input {{ $size }}" class="w-28" />
                <x-ispa::button :size="$size">Save</x-ispa::button>
            </div>
        @endforeach
    </section>
</div>
