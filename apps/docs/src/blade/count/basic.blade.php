<div class="space-y-4 p-6" x-data="{ orders: 1280, revenue: 48500000, rate: 0.124, visitors: 1290 }">
    <p class="text-sm text-ink-muted">
        The server renders the final number. It counts to a new value when the value changes, and a number further
        down the page counts up from zero when it scrolls into view.
    </p>
    <dl class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <x-ispa::box>
            <dt class="text-sm text-ink-muted">Orders</dt>
            <dd class="text-2xl font-semibold tabular-nums"><x-ispa::count :value="1280" x-ispa-count="orders" data-testid="orders" /></dd>
        </x-ispa::box>
        <x-ispa::box>
            <dt class="text-sm text-ink-muted">Revenue</dt>
            <dd class="text-2xl font-semibold tabular-nums">
                <x-ispa::count :value="48500000" :format="['style' => 'currency', 'currency' => 'VND']" duration="slower" x-ispa-count="revenue" />
            </dd>
        </x-ispa::box>
        <x-ispa::box>
            <dt class="text-sm text-ink-muted">Conversion</dt>
            <dd class="text-2xl font-semibold tabular-nums">
                <x-ispa::count :value="0.124" :format="['style' => 'percent', 'minimumFractionDigits' => 1, 'maximumFractionDigits' => 1]" x-ispa-count="rate" />
            </dd>
        </x-ispa::box>
        <x-ispa::box>
            <dt class="text-sm text-ink-muted">Visitors (odometer)</dt>
            <dd class="text-2xl font-semibold"><x-ispa::count :value="1290" mode="odometer" x-ispa-count.odometer="visitors" data-testid="visitors" /></dd>
        </x-ispa::box>
    </dl>
    <div class="flex flex-wrap items-center gap-2">
        <x-ispa::button variant="primary" x-on:click="orders = (orders ?? 0) + 345; revenue += 12750000; rate = Math.min(1, rate + 0.031); visitors += 100">Add sales</x-ispa::button>
        <x-ispa::button x-on:click="orders = 1280; revenue = 48500000; rate = 0.124; visitors = 1290">Reset</x-ispa::button>
        <x-ispa::button variant="ghost" x-on:click="orders = null">Clear orders</x-ispa::button>
    </div>

    <div class="h-[120vh]" aria-hidden="true"></div>
    <x-ispa::box>
        <p class="text-sm text-ink-muted">Below the fold: this number counts up when it comes into view.</p>
        <p class="text-2xl font-semibold tabular-nums"><x-ispa::count :value="36500" data-testid="entrance" /></p>
    </x-ispa::box>
</div>
