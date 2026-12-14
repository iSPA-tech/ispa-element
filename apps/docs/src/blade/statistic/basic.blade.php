<div class="space-y-4 p-6" x-data="{ orders: 1280, revenue: 48500.5 }">
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <x-ispa::box><x-ispa::statistic title="Orders" :value="1280" data-testid="orders" x-ispa-count="orders" /></x-ispa::box>
        <x-ispa::box><x-ispa::statistic title="Revenue" :value="48500.5" :precision="2" prefix="$" /></x-ispa::box>
        <x-ispa::box><x-ispa::statistic title="Conversion" :value="12.4" :precision="1" suffix="%" :value-style="['color' => 'var(--color-success-ink)']" /></x-ispa::box>
        <x-ispa::box><x-ispa::statistic title="Plan" value="Business" /></x-ispa::box>
    </div>
    <div class="flex flex-wrap gap-2">
        <x-ispa::button variant="primary" data-testid="add" x-on:click="orders += 345; revenue += 12750.25">Add sales</x-ispa::button>
        <x-ispa::button x-on:click="orders = 1280; revenue = 48500.5">Reset</x-ispa::button>
    </div>
</div>
