<div class="max-w-xl space-y-6 p-6" x-data="{ stay: ['2026-12-10', '2026-12-14'], period: ['2026-12-01', '2026-12-31'], slot: null }">
    <section class="space-y-2" aria-labelledby="rp-dayjs">
        <h2 id="rp-dayjs" class="text-sm font-semibold">A pair of dates</h2>
        <x-ispa::range-picker name="stay" :model-value="['2026-12-10', '2026-12-14']" x-model="stay" aria-label="Start date" data-testid="stay" />
        <p class="text-sm text-ink-muted" data-testid="stay-value" x-text="'Stay: ' + (stay || []).join(' to ')">Stay: 2026-12-10 to 2026-12-14</p>
    </section>

    <section class="space-y-2" aria-labelledby="rp-string">
        <h2 id="rp-string" class="text-sm font-semibold">A value format, and presets</h2>
        <x-ispa::range-picker name="period" :model-value="['2026-12-01', '2026-12-31']" value-format="YYYY-MM-DD" x-model="period" :presets="[['label' => 'First week', 'value' => ['2026-12-01', '2026-12-07']]]" aria-label="Period start" data-testid="period" />
        <p class="text-sm text-ink-muted" data-testid="period-value" x-text="'Period: ' + (period || []).join(' to ')">Period: 2026-12-01 to 2026-12-31</p>
    </section>

    <section class="space-y-2" aria-labelledby="rp-time">
        <h2 id="rp-time" class="text-sm font-semibold">With a time</h2>
        <x-ispa::range-picker name="window" show-time format="YYYY-MM-DD HH:mm" x-model="slot" aria-label="Window start" class="w-96 max-w-full" data-testid="window" />
        <p class="text-sm text-ink-muted" data-testid="window-value" x-text="'Window: ' + (slot || []).map((d) => d.slice(0, 16)).join(' to ')">Window: </p>
    </section>

    <section class="space-y-2" aria-labelledby="rp-states">
        <h2 id="rp-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::range-picker :model-value="['2026-12-10', '2026-12-14']" disabled aria-label="Disabled range" />
            <x-ispa::range-picker status="error" aria-label="Range with an error" />
        </div>
    </section>
</div>
