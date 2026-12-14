<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="strip-four">
      <h2 id="strip-four" class="text-sm font-semibold">Four columns</h2>
      <i-stat-strip :cols="4">
        <i-stat-tile label="Orders" :value="1284" :delta="8.1" />
        <i-stat-tile label="Revenue" :value="48500000" format="currency" :delta="-2.4" />
        <i-stat-tile label="Refund rate (lower is better)" :value="1.8" format="percent" :delta="-0.6" reverse />
        <i-stat-tile label="Waiting for shipment" :value="23" tone="warning" badge="Ship today" />
      </i-stat-strip>
    </section>

    <section class="space-y-2" aria-labelledby="strip-five">
      <h2 id="strip-five" class="text-sm font-semibold">Five columns: on a phone the odd last tile spans the row</h2>
      <i-stat-strip :cols="5">
        <i-stat-tile label="Visitors" :value="98765" :spark="[4, 6, 5, 8, 7, 9, 12]" />
        <i-stat-tile label="Sessions" :value="143210" :spark="[6, 7, 9, 8, 11, 13, 14]" :spark-slot="3" />
        <!-- An all-zero series draws no spark. -->
        <i-stat-tile label="Pages per session" :value="2.7" :fraction-digits="1" :spark="[0, 0, 0]" />
        <i-stat-tile label="Bounce rate" :value="41.3" format="percent" />
        <i-stat-tile label="Open reports" :value="2" to="/?example=stat-tile/basic" description="Open the list" />
      </i-stat-strip>
    </section>
  </div>
</template>
