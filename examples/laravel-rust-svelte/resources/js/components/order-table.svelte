<script lang="ts">
    import { IButton, IDrawer, ITable, ITag, type ITableColumn } from '@ispa-tech/element-svelte';
    import type { Order } from './order';

    let { orders }: { orders: Order[] } = $props();
    let order = $state<Order>();
    let open = $state(false);

    function show(row: Order) {
        order = row;
        open = true;
    }
</script>

{#snippet cell(row: Order, column: ITableColumn, value: unknown)}
    {#if column.dataIndex === 'id'}
        <IButton variant="link" onclick={() => show(row)}>{row.id}</IButton>
    {:else if column.dataIndex === 'paid'}
        <ITag color={row.paid ? 'success' : 'warning'}>{row.paid ? 'Paid' : 'Open'}</ITag>
    {:else}
        {value}
    {/if}
{/snippet}

<ITable
    rowKey="id"
    size="middle"
    dataSource={orders}
    pageSize={5}
    {cell}
    columns={[
        { title: 'Order', dataIndex: 'id' },
        {
            title: 'Customer',
            dataIndex: 'customer',
            sorter: (a: Order, b: Order) => a.customer.localeCompare(b.customer),
        },
        { title: 'Total', dataIndex: 'total', align: 'right', sorter: (a: Order, b: Order) => a.total - b.total },
        { title: 'State', dataIndex: 'paid' },
    ]}
/>
<IDrawer bind:open title={`Order ${order?.id ?? ''}`}>{order?.customer}: {order?.total}</IDrawer>
