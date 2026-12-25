<script lang="ts">
    import {
        IBadge,
        ICard,
        IDescriptions,
        IDivider,
        IProgress,
        IStatistic,
        ISteps,
        ITabs,
        ITimeline,
        ITimelineItem,
    } from '@ispa-tech/element-svelte';
    import OrderForm from '@/components/order-form.svelte';
    import OrderTable from '@/components/order-table.svelte';
    import type { Order } from '@/components/order';

    let { orders }: { orders: Order[] } = $props();
</script>

{#snippet onTrack()}<IBadge variant="success">On track</IBadge>{/snippet}
{#snippet form()}<OrderForm />{/snippet}
{#snippet list()}<OrderTable {orders} />{/snippet}
{#snippet history()}
    <ITimeline aria-label="History">
        <ITimelineItem color="success">Payment received</ITimelineItem>
        <ITimelineItem>Packed</ITimelineItem>
    </ITimeline>
{/snippet}

<main class="mx-auto grid max-w-4xl grid-cols-1 gap-6 px-6 py-10">
    <h1 class="text-2xl font-semibold">Orders</h1>
    <div class="grid gap-6 sm:grid-cols-2">
        <ICard title="Today">
            <IStatistic title="Orders" value={1284} />
        </ICard>
        <ICard title="This month" extra={onTrack}>
            <IProgress percent={72} aria-label="Goal of the month" />
        </ICard>
    </div>
    <ISteps current={1} items={[{ title: 'Paid' }, { title: 'Packed' }, { title: 'Sent' }]} aria-label="Order 1042" />
    <IDescriptions
        bordered
        column={2}
        items={[
            { label: 'Customer', value: 'An Nguyen' },
            { label: 'City', value: 'Hue' },
        ]}
    />
    <IDivider />
    <ITabs
        label="Order"
        items={[
            { key: 'new', label: 'New order', content: form },
            { key: 'list', label: 'All orders', content: list },
            { key: 'history', label: 'History', content: history },
        ]}
    />
</main>
