@php
    $plans = [
        ['label' => 'Starter', 'value' => 'starter', 'description' => 'One website, support by email.', 'extra' => '$9'],
        ['label' => 'Professional', 'value' => 'pro', 'description' => 'Several websites and a whole team.', 'extra' => '$29'],
        ['label' => 'Agency', 'value' => 'agency', 'description' => 'Closed to new customers for now.', 'extra' => '$89', 'disabled' => true],
    ];
@endphp
<div class="max-w-2xl space-y-6 p-6" x-data="{ plan: 'pro' }">
    <section class="space-y-2" aria-labelledby="card-plans">
        <h2 id="card-plans" class="text-sm font-semibold">Cards in two columns</h2>
        <x-ispa::radio-group name="plan" model-value="pro" option-type="card" :cols="2" :options="$plans" aria-labelledby="card-plans" x-on:change="plan = $event.target.value" />
        <p class="text-sm text-ink-muted" data-testid="plan" x-text="`Plan: ${plan}`">Plan: pro</p>
    </section>
</div>
