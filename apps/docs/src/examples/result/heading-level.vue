<template>
  <!-- The result is the whole page, so its title is the heading of level 1. -->
  <main class="p-6">
    <i-result status="success" title="Payment received" sub-title="Order 2041 is paid." :heading-level="1">
      <section class="space-y-1">
        <h2 class="font-semibold">What happens next</h2>
        <p>The customer gets an email with the receipt.</p>
      </section>
    </i-result>
  </main>
</template>
