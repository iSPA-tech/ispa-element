<script setup lang="ts">
import { ref } from 'vue';
import type { Order } from './order';

defineProps<{ orders: Order[] }>();

const order = ref<Order>();
const open = ref(false);
const columns = [
    { title: 'Order', dataIndex: 'id', key: 'id' },
    {
        title: 'Customer',
        dataIndex: 'customer',
        key: 'customer',
        sorter: (a: Order, b: Order) => a.customer.localeCompare(b.customer),
    },
    {
        title: 'Total',
        dataIndex: 'total',
        key: 'total',
        align: 'right',
        sorter: (a: Order, b: Order) => a.total - b.total,
    },
    { title: 'State', dataIndex: 'paid', key: 'paid' },
];

function show(row: Order) {
    order.value = row;
    open.value = true;
}
</script>

<template>
    <i-table
        row-key="id"
        size="middle"
        :data-source="orders"
        :columns="columns"
        :pagination="{ defaultPageSize: 5 }"
        :scroll="{ x: 'max-content' }"
    >
        <template #bodyCell="{ column, record }">
            <i-button v-if="column.key === 'id'" variant="link" @click="show(record)">{{ record.id }}</i-button>
            <i-tag v-else-if="column.key === 'paid'" :color="record.paid ? 'green' : 'orange'">
                {{ record.paid ? 'Paid' : 'Open' }}
            </i-tag>
        </template>
    </i-table>
    <i-drawer v-model="open" :title="`Order ${order?.id ?? ''}`">{{ order?.customer }}: {{ order?.total }}</i-drawer>
</template>
