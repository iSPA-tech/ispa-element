<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="strip-four">
        <h2 id="strip-four" class="text-sm font-semibold">Four columns</h2>
        <x-ispa::stat-strip :cols="4">
            <x-ispa::stat-tile label="Orders" :value="1284" :delta="8.1" />
            <x-ispa::stat-tile label="Revenue" :value="48500000" format="currency" :delta="-2.4" />
            <x-ispa::stat-tile label="Refund rate (lower is better)" :value="1.8" format="percent" :delta="-0.6" reverse />
            <x-ispa::stat-tile label="Waiting for shipment" :value="23" tone="warning" badge="Ship today" />
        </x-ispa::stat-strip>
    </section>

    <section class="space-y-2" aria-labelledby="strip-five">
        <h2 id="strip-five" class="text-sm font-semibold">Five columns: on a phone the odd last tile spans the row</h2>
        <x-ispa::stat-strip :cols="5">
            <x-ispa::stat-tile label="Visitors" :value="98765" />
            <x-ispa::stat-tile label="Sessions" :value="143210" />
            <x-ispa::stat-tile label="Pages per session" :value="2.7" :fraction-digits="1" />
            <x-ispa::stat-tile label="Bounce rate" :value="41.3" format="percent" />
            <x-ispa::stat-tile label="Open reports" :value="2" to="/blade/stat-tile/basic.html" description="Open the list" />
        </x-ispa::stat-strip>
    </section>
</div>
