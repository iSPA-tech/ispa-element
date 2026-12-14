<script setup lang="ts">
import { ref } from 'vue'

const repeat = ref(false)
const allDay = ref(true)
const autoPassword = ref(true)
const digest = ref(false)
const twoFactor = ref(true)
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="switch-state-text">
      <h2 id="switch-state-text" class="text-sm font-semibold">State text</h2>
      <p class="text-sm text-ink-muted">The text names the switch, and a click on it toggles the switch.</p>
      <div class="flex flex-col items-start gap-3">
        <i-switch v-model="repeat" text-on="Repeat this event" color-off="secondary" show-icon size="small" />
        <i-switch v-model="allDay" text-on="All day" color-off="secondary" show-icon size="small" />
        <i-switch v-model="autoPassword" text-on="Turned on" text-off="Turned off" size="small" />
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="switch-title">
      <h2 id="switch-title" class="text-sm font-semibold">Title and description</h2>
      <i-box>
        <i-switch
          v-model="digest"
          title="Weekly digest"
          desc="A summary of new orders and comments, every Monday morning."
          float="right"
        />
        <i-switch
          v-model="twoFactor"
          title="Two-step sign-in"
          desc="Ask for a code from your phone after the password."
          float="right"
          color-on="primary"
        />
      </i-box>
    </section>
  </div>
</template>
