<template>
  <div class="grid gap-6 p-6 lg:grid-cols-2">
    <i-box>
      <i-result status="success" title="Payment received" sub-title="Order 2041 is paid. The customer gets an email with the receipt.">
        <template #extra>
          <i-button variant="primary" size="md" href="/?example=button/variants" as="a">Back to orders</i-button>
          <i-button size="md">Print the receipt</i-button>
        </template>
      </i-result>
    </i-box>
    <i-box>
      <i-result status="error" title="The import stopped" sub-title="3 of 120 rows could not be read.">
        <template #extra><i-button size="md">Download the error list</i-button></template>
        <ul class="list-disc space-y-1 pl-5">
          <li>Row 14: the email address is missing.</li>
          <li>Row 57: the date is not a date.</li>
          <li>Row 98: the price is negative.</li>
        </ul>
      </i-result>
    </i-box>
    <i-box>
      <i-result status="404" title="Page not found" sub-title="The page was moved or never existed." />
    </i-box>
    <i-box>
      <i-result status="info" title="Nothing to review" sub-title="New submissions will show up here." />
    </i-box>
  </div>
</template>
