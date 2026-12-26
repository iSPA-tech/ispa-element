<script lang="ts">
  import { IRadioGroup } from '@ispa-tech/element-svelte'

  const plans = [
    { value: 'starter', label: 'Starter', description: 'One website, support by email.', extra: '$9' },
    { value: 'pro', label: 'Professional', description: 'Several websites and a whole team.', extra: '$29' },
    { value: 'agency', label: 'Agency', description: 'Closed to new customers for now.', extra: '$89', disabled: true },
  ]
  let plan = $state('pro')
</script>

<div class="max-w-2xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="card-plans">
    <h2 id="card-plans" class="text-sm font-semibold">Cards in two columns</h2>
    <IRadioGroup look="card" cols={2} aria-labelledby="card-plans" name="plan" options={plans} bind:value={plan} />
    <p class="text-sm text-ink-muted" data-testid="plan">Plan: {plan}</p>
  </section>
</div>
