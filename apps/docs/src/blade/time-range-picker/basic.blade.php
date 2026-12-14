<div class="max-w-xl space-y-6 p-6" x-data="{ hours: ['08:00', '17:30'], shift: null }">
    <section class="space-y-2" aria-labelledby="trp-string">
        <h2 id="trp-string" class="text-sm font-semibold">Strings with valueFormat</h2>
        <x-ispa::time-range-picker name="hours" :model-value="['08:00', '17:30']" format="HH:mm" value-format="HH:mm" x-model="hours" aria-label="Opens at" data-testid="hours" />
        <p class="text-sm text-ink-muted" data-testid="hours-value" x-text="'Hours: ' + (hours || []).join(' to ')">Hours: 08:00 to 17:30</p>
    </section>

    <section class="space-y-2" aria-labelledby="trp-empty">
        <h2 id="trp-empty" class="text-sm font-semibold">Starting empty</h2>
        <x-ispa::time-range-picker name="shift" format="HH:mm" x-model="shift" aria-label="Shift starts" data-testid="shift" />
        <p class="text-sm text-ink-muted" data-testid="shift-value" x-text="'Shift: ' + (shift || []).map((t) => t.slice(0, 5)).join(' to ')">Shift: </p>
    </section>

    <section class="space-y-2" aria-labelledby="trp-states">
        <h2 id="trp-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::time-range-picker :model-value="['08:00:00', '17:00:00']" disabled aria-label="Disabled" />
            <x-ispa::time-range-picker status="error" aria-label="With an error" />
        </div>
    </section>
</div>
