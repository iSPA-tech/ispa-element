{{-- lang: vi --}}
<div class="max-w-xl space-y-6 p-6" x-data="{ hen: '2026-12-14' }">
    <section class="space-y-2" aria-labelledby="dpvi-day">
        <h2 id="dpvi-day" class="text-sm font-semibold">Ngày hẹn</h2>
        {{-- On a Vietnamese page the field shows the day first (dd/MM/yyyy) and still posts the ISO value. --}}
        <x-ispa::date-picker name="hen" model-value="2026-12-14" x-model="hen" aria-label="Ngày hẹn" data-testid="hen" />
        <p class="text-sm text-ink-muted" data-testid="hen-value" x-text="'Ngày hẹn: ' + (hen || '')">Ngày hẹn: 2026-12-14</p>
    </section>
</div>
