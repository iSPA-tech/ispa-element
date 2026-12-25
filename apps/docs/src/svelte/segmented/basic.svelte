<script lang="ts">
  import { ISegmented } from '@ispa-tech/element-svelte'

  const periods = ['Day', 'Week', 'Month', 'Quarter', 'Year'].map((label) => ({ label, value: label.toLowerCase(), disabled: label === 'Quarter' }))
  let period = $state('week')
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="segmented-period">
    <h2 id="segmented-period" class="text-sm font-semibold">Five options, one disabled</h2>
    <ISegmented aria-label="Reporting period" name="period" options={periods} bind:value={period} />
    <p class="text-sm text-ink-muted" data-testid="period">Showing: {period}</p>
  </section>

  <section class="space-y-2" aria-labelledby="segmented-small">
    <h2 id="segmented-small" class="text-sm font-semibold">Small</h2>
    <ISegmented size="sm" aria-label="View" name="view" options={[{ label: 'List', value: 'list' }, { label: 'Board', value: 'board' }]} value="list" />
  </section>

  <section class="space-y-2" aria-labelledby="segmented-long">
    <h2 id="segmented-long" class="text-sm font-semibold">Long labels</h2>
    <ISegmented aria-label="Chu kỳ thanh toán" name="cycle" options={[{ label: 'Theo tháng', value: 'monthly' }, { label: 'Theo năm (tiết kiệm 20%)', value: 'yearly' }]} value="monthly" />
  </section>
</div>
