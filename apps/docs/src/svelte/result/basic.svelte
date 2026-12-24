<script lang="ts">
  import { IButton, IResult } from '@ispa-tech/element-svelte'

  const card = 'bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'
</script>

{#snippet orders()}
  <IButton variant="primary" size="md" href="/?example=button/variants">Back to orders</IButton>
  <IButton size="md">Print the receipt</IButton>
{/snippet}
{#snippet errors()}<IButton size="md">Download the error list</IButton>{/snippet}

<div class="grid gap-6 p-6 lg:grid-cols-2">
  <div class={card}>
    <IResult status="success" title="Payment received" subTitle="Order 2041 is paid. The customer gets an email with the receipt." extra={orders} />
  </div>
  <div class={card}>
    <IResult status="error" title="The import stopped" subTitle="3 of 120 rows could not be read." extra={errors}>
      <ul class="list-disc space-y-1 pl-5">
        <li>Row 14: the email address is missing.</li>
        <li>Row 57: the date is not a date.</li>
        <li>Row 98: the price is negative.</li>
      </ul>
    </IResult>
  </div>
  <div class={card}>
    <IResult status="404" title="Page not found" subTitle="The page was moved or never existed." />
  </div>
  <div class={card}>
    <IResult title="Nothing to review" subTitle="New submissions will show up here." />
  </div>
</div>
