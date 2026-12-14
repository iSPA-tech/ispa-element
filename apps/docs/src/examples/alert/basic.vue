<script setup lang="ts">
import { ref } from 'vue'

const saved = ref(true)
</script>

<template>
  <div class="max-w-2xl space-y-6 p-6">
    <section aria-labelledby="alert-variants">
      <h2 id="alert-variants" class="mb-2 text-sm font-semibold">Variants</h2>
      <i-alert>Maintenance is planned for Sunday at 02:00.</i-alert>
      <i-alert variant="info">A new version of the editor is available.</i-alert>
      <i-alert variant="success">Your changes are saved.</i-alert>
      <i-alert variant="warning">Your plan reaches its storage limit in 3 days.</i-alert>
      <i-alert variant="danger">The payment failed. Update the card to keep the site online.</i-alert>
    </section>

    <section aria-labelledby="alert-title">
      <h2 id="alert-title" class="mb-2 text-sm font-semibold">Title and accent</h2>
      <i-alert variant="danger" accent title="You do not have permission to open this page">
        Ask an administrator for the "Manage users" permission, then
        <a class="font-medium underline" href="/?example=button/variants">go back to the dashboard</a>.
      </i-alert>
      <i-alert variant="warning" accent>An accent alert without a title.</i-alert>
    </section>

    <section aria-labelledby="alert-dismiss">
      <h2 id="alert-dismiss" class="mb-2 text-sm font-semibold">Dismissible</h2>
      <i-alert v-model="saved" variant="success" dismissible title="Password changed">
        Use the new password the next time you sign in.
      </i-alert>
      <i-button v-if="!saved" @click="saved = true">Show the message again</i-button>
    </section>
  </div>
</template>
