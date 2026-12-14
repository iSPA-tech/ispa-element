<template>
  <div class="space-y-8 p-6">
    <section class="space-y-2" aria-labelledby="descriptions-plain">
      <h2 id="descriptions-plain" class="text-sm font-semibold">Plain, responsive columns</h2>
      <i-descriptions :column="{ xs: 1, sm: 2, lg: 3 }">
        <i-descriptions-item label="Name">Nguyen Van Linh</i-descriptions-item>
        <i-descriptions-item label="City">Hue</i-descriptions-item>
        <i-descriptions-item label="Phone">0905 000 111</i-descriptions-item>
        <i-descriptions-item label="Address" :span="2">12 Le Loi, Phu Hoi ward, Hue city</i-descriptions-item>
        <i-descriptions-item><template #label>Status</template>Active</i-descriptions-item>
      </i-descriptions>
    </section>

    <section class="space-y-2" aria-labelledby="descriptions-bordered">
      <h2 id="descriptions-bordered" class="text-sm font-semibold">Bordered, small</h2>
      <i-descriptions bordered size="small" :column="2">
        <i-descriptions-item label="Plan">Pro</i-descriptions-item>
        <i-descriptions-item label="Seats">10</i-descriptions-item>
        <i-descriptions-item label="Notes" :span="2">Billed yearly. The invoice is sent to the owner on the first of the month.</i-descriptions-item>
      </i-descriptions>
    </section>
  </div>
</template>
