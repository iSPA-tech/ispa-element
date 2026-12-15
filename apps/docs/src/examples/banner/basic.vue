<script setup lang="ts">
</script>

<template>
  <div class="min-h-80 p-6 pt-20">
    <i-banner storage-key="gate-news" label="News">
      We shipped the new release. Read what changed.
    </i-banner>
    <i-banner variant="consent" storage-key="gate-cookies" label="Cookies">
      We use cookies to remember your language. You can change this at any time.
      <template #actions="{ close }">
        <button type="button" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary" @click="close">Accept</button>
        <button type="button" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" @click="close">Decline</button>
      </template>
    </i-banner>
    <p class="text-sm/6 text-ink-muted">The page keeps working behind the banners; closing one remembers the choice on this device.</p>
  </div>
</template>
