<div class="space-y-4 p-6">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <x-ispa::stat-tile label="Page views" :value="12480" :previous="10400" description="Compared with last week" />
        <x-ispa::stat-tile label="Revenue" :value="192900000" format="currency" :delta="-3.2" />
        <x-ispa::stat-tile label="Conversion rate" :value="4.6" format="percent" :delta="0" />
        <x-ispa::stat-tile label="Average response time (lower is better)" :value="2.4" :fraction-digits="1" :delta="12" reverse suffix="s" />
        <x-ispa::stat-tile label="Email quota" :value="940" suffix="/ 1,000" :meter="94" tone="warning" badge="Top up soon" />
        <x-ispa::stat-tile label="Failed payments" :value="7" tone="danger" value-tone="danger" badge="Needs review" />
        <x-ispa::stat-tile label="Published posts" :value="318" value-tone="success" tone="success" badge="On track" />
        <x-ispa::stat-tile label="Plan" value="Business">
            <x-slot:description>Renews on <strong class="font-medium text-ink-muted">1 March</strong></x-slot:description>
        </x-ispa::stat-tile>
    </div>

    <div class="grid gap-3 sm:grid-cols-3" x-data="{ opened: 0 }">
        <x-ispa::stat-tile as="button" label="Opens a panel (button tile)" :value="3" description="Activate to count" x-on:click="opened += 1" />
        <x-ispa::stat-tile label="Goes to the button examples (link tile)" :value="3" to="/blade/button/basic.html" description="Three examples" />
        <x-ispa::stat-tile label="Loading" loading />
        <p class="text-sm text-ink-muted sm:col-span-3" data-testid="opened" x-text="`Panel opened: ${opened}`">Panel opened: 0</p>
    </div>
</div>
