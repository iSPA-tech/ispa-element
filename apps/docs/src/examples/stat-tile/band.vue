<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="band-three">
      <h2 id="band-three" class="text-sm font-semibold">Three columns</h2>
      <i-stat-strip :cols="3">
        <i-stat-tile label="Orders" :value="1284" :delta="8.1" />
        <i-stat-tile label="Revenue" :value="48500000" format="currency" :delta="-2.4" />
        <i-stat-tile label="Waiting for shipment" :value="23" tone="warning" badge="Ship today" />
      </i-stat-strip>
    </section>

    <section class="space-y-2" aria-labelledby="band-four">
      <h2 id="band-four" class="text-sm font-semibold">Four columns asked, three tiles: three are drawn</h2>
      <i-stat-strip :cols="4">
        <i-stat-tile label="Refund rate (lower is better)" :value="1.8" format="percent" :delta="-0.6" reverse />
        <i-stat-tile label="Email quota" :value="940" suffix="/ 1,000" :meter="94" tone="warning" />
        <i-stat-tile label="Failed payments" :value="7" tone="danger" value-tone="danger" />
      </i-stat-strip>
    </section>

    <section class="space-y-2" aria-labelledby="band-five">
      <h2 id="band-five" class="text-sm font-semibold">Five columns: on a phone the odd last tile spans the row</h2>
      <i-stat-strip :cols="5">
        <i-stat-tile label="Visitors" :value="98765" />
        <i-stat-tile label="Sessions" :value="143210" />
        <i-stat-tile label="Pages per session" :value="2.7" :fraction-digits="1" />
        <i-stat-tile label="Bounce rate" :value="41.3" format="percent" />
        <i-stat-tile label="Open reports" :value="2" to="/?example=stat-tile/figures" description="Open the list" />
      </i-stat-strip>
    </section>

    <section class="space-y-2" aria-labelledby="band-six">
      <h2 id="band-six" class="text-sm font-semibold">Six columns asked, five tiles: five are drawn</h2>
      <i-stat-strip :cols="6">
        <i-stat-tile label="Posts" :value="318" />
        <i-stat-tile label="Pages" :value="42" />
        <i-stat-tile label="Comments" :value="1204" />
        <i-stat-tile label="Members" :value="87" />
        <i-stat-tile label="Plan" value="Business" />
      </i-stat-strip>
    </section>
  </div>
</template>
