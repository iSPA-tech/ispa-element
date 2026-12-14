@php
    $periods = [
        ['label' => 'Day', 'value' => 'day'],
        ['label' => 'Week', 'value' => 'week'],
        ['label' => 'Month', 'value' => 'month'],
        ['label' => 'Quarter', 'value' => 'quarter', 'disabled' => true],
        ['label' => 'Year', 'value' => 'year'],
    ];
    $views = [['label' => 'List', 'value' => 'list'], ['label' => 'Board', 'value' => 'board']];
    // Vietnamese runs longer than English: the indicator is measured, so any label length works.
    $cycles = [['label' => 'Theo tháng', 'value' => 'monthly'], ['label' => 'Theo năm (tiết kiệm 20%)', 'value' => 'yearly']];
@endphp
<div class="space-y-6 p-6" x-data="{ period: 'week', view: 'list' }">
    <section class="space-y-2" aria-labelledby="segmented-period">
        <h2 id="segmented-period" class="text-sm font-semibold">Five options, one disabled</h2>
        <x-ispa::segmented model-value="week" :options="$periods" aria-label="Reporting period" x-model="period" />
        <p class="text-sm text-ink-muted" data-testid="period" x-text="`Showing: ${period}`">Showing: week</p>
    </section>

    <section class="space-y-2" aria-labelledby="segmented-small">
        <h2 id="segmented-small" class="text-sm font-semibold">Small</h2>
        <x-ispa::segmented model-value="list" :options="$views" size="sm" aria-label="View" x-model="view" />
    </section>

    <section class="space-y-2" aria-labelledby="segmented-long">
        <h2 id="segmented-long" class="text-sm font-semibold">Long labels</h2>
        <x-ispa::segmented model-value="monthly" :options="$cycles" aria-label="Chu kỳ thanh toán" />
    </section>
</div>
