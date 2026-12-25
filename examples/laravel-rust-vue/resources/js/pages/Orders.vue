<script setup lang="ts">
import { ref } from 'vue';
import OrderForm from '@/components/order-form.vue';
import OrderTable from '@/components/order-table.vue';
import type { Order } from '@/components/order';

defineProps<{ orders: Order[] }>();

const tab = ref('new');
</script>

<template>
    <main class="mx-auto grid max-w-4xl grid-cols-1 gap-6 px-6 py-10">
        <h1 class="text-2xl font-semibold">Orders</h1>
        <div class="grid gap-6 sm:grid-cols-2">
            <i-card title="Today">
                <i-statistic title="Orders" :value="1284" />
            </i-card>
            <i-card title="This month">
                <template #extra><i-badge variant="success">On track</i-badge></template>
                <i-progress :percent="72" aria-label="Goal of the month" />
            </i-card>
        </div>
        <i-steps
            :current="1"
            :items="[{ title: 'Paid' }, { title: 'Packed' }, { title: 'Sent' }]"
            aria-label="Order 1042"
        />
        <i-descriptions bordered :column="2">
            <i-descriptions-item label="Customer">An Nguyen</i-descriptions-item>
            <i-descriptions-item label="City">Hue</i-descriptions-item>
        </i-descriptions>
        <i-divider />
        <i-tabs v-model="tab" aria-label="Order">
            <i-tab-panel key="new" tab="New order"><OrderForm /></i-tab-panel>
            <i-tab-panel key="list" tab="All orders"><OrderTable :orders="orders" /></i-tab-panel>
            <i-tab-panel key="history" tab="History">
                <i-timeline aria-label="History">
                    <i-timeline-item color="green">Payment received</i-timeline-item>
                    <i-timeline-item>Packed</i-timeline-item>
                </i-timeline>
            </i-tab-panel>
        </i-tabs>
    </main>
</template>
