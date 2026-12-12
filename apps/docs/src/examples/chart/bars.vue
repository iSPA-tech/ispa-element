<template>
  <div class="space-y-6 p-6">
    <i-box>
      <h2 class="text-sm font-semibold">Orders per weekday</h2>
      <p class="text-sm text-ink-muted">Columns for a short list of categories.</p>
      <i-chart
        type="bars"
        :series="[{ name: 'Orders', data: [42, 58, 51, 67, 73, 39, 28] }]"
        :categories="['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']"
      />
    </i-box>

    <i-box>
      <h2 class="text-sm font-semibold">Tickets by state, per team</h2>
      <p class="text-sm text-ink-muted">Horizontal bars keep long names readable. The status palette is for real statuses only.</p>
      <i-chart
        type="bars"
        horizontal
        palette="status"
        :status-keys="['success', 'warning', 'danger']"
        :series="[
          { name: 'Resolved', data: [34, 21, 18, 9] },
          { name: 'Waiting', data: [6, 11, 4, 7] },
          { name: 'Overdue', data: [1, 3, 0, 5] },
        ]"
        :categories="['Customer support', 'Billing and payments', 'Technical operations', 'Partner onboarding']"
        :options="{ chart: { stacked: true } }"
      />
    </i-box>
  </div>
</template>
