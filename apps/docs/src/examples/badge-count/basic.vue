<script setup lang="ts">
import { ref } from 'vue'

const unread = ref(8)
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="badge-count-corner">
      <h2 id="badge-count-corner" class="text-sm font-semibold">On a corner</h2>
      <div class="flex flex-wrap items-center gap-8 pt-2">
        <i-badge-count :count="unread"><i-button size="md" aria-label="Inbox, unread">Inbox</i-button></i-badge-count>
        <i-badge-count :count="120"><i-button size="md">Comments</i-button></i-badge-count>
        <i-badge-count :count="1200" :overflow-count="999"><i-button size="md">Orders</i-button></i-badge-count>
        <i-badge-count :count="0" show-zero><i-button size="md">Drafts</i-button></i-badge-count>
        <i-badge-count dot><i-button size="md">Updates</i-button></i-badge-count>
      </div>
      <div class="flex flex-wrap gap-2">
        <i-button @click="unread += 95">Add 95 unread</i-button>
        <i-button variant="ghost" @click="unread = 0">Mark all read</i-button>
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="badge-count-inline">
      <h2 id="badge-count-inline" class="text-sm font-semibold">Alone, and as a status</h2>
      <div class="flex flex-wrap items-center gap-6">
        <span class="text-sm">Waiting <i-badge-count :count="5" /></span>
        <i-badge-count status="success" text="Enabled" />
        <i-badge-count status="processing" text="Running" />
        <i-badge-count status="warning" text="Degraded" />
        <i-badge-count status="error" text="Stopped" />
        <i-badge-count status="default" text="Off" />
      </div>
    </section>
  </div>
</template>
