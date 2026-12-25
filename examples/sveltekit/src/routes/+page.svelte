<script lang="ts">
  // The whole page is HTML when it arrives, and works on from there.
  import { IBadge, ICard, IDescriptions, IDivider, IProgress, IStatistic, ISteps, ITabs, ITimeline, ITimelineItem } from '@ispa-tech/element-svelte'
  import OrderForm from '#lib/order-form.svelte'
  import Orders from '#lib/orders.svelte'

  let { data } = $props()
</script>

<svelte:head><title>iSPA Element in SvelteKit</title></svelte:head>

{#snippet onTrack()}<IBadge variant="success">On track</IBadge>{/snippet}
{#snippet form()}<OrderForm />{/snippet}
{#snippet list()}<Orders orders={data.orders} />{/snippet}
{#snippet history()}
  <ITimeline aria-label="History">
    <ITimelineItem color="success">Payment received</ITimelineItem>
    <ITimelineItem>Packed</ITimelineItem>
  </ITimeline>
{/snippet}

<main>
  <h1>Orders</h1>
  <div class="figures">
    <ICard title="Today">
      <IStatistic title="Orders" value={1284} />
    </ICard>
    <ICard title="This month" extra={onTrack}>
      <IProgress percent={72} aria-label="Goal of the month" />
    </ICard>
  </div>
  <ISteps current={1} items={[{ title: 'Paid' }, { title: 'Packed' }, { title: 'Sent' }]} aria-label="Order 1042" />
  <IDescriptions bordered column={2} items={[{ label: 'Customer', value: 'An Nguyen' }, { label: 'City', value: 'Hue' }]} />
  <IDivider />
  <ITabs
    label="Order"
    items={[{ key: 'new', label: 'New order', content: form }, { key: 'list', label: 'All orders', content: list }, { key: 'history', label: 'History', content: history }]}
  />
</main>
