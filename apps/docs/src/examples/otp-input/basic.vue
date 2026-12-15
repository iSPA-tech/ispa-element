<script setup lang="ts">
import { ref } from 'vue'

const code = ref('')
const done = ref('')
</script>

<template>
  <div class="grid gap-8 p-6">
    <section class="grid gap-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Six digits</h3>
      <i-otp-input v-model="code" @complete="done = $event" />
      <p class="m-0 text-sm text-ink-muted" data-testid="done">{{ done ? `Code entered: ${done}` : 'Waiting for the code' }}</p>
    </section>
    <section class="grid gap-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Hidden as you type</h3>
      <i-otp-input model-value="4821" masked label="PIN" />
    </section>
    <section class="grid gap-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Wrong code</h3>
      <i-otp-input model-value="123456" invalid />
      <p class="m-0 text-sm text-danger-ink">That code is not right. Check the message and try again.</p>
    </section>
  </div>
</template>
