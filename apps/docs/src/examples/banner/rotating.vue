<script setup lang="ts">
import { ref } from 'vue'

const messages = ['Giao hàng miễn phí trong tuần này', 'Bộ sưu tập mới đã có tại cửa hàng', 'Đặt lịch hẹn để được tư vấn riêng']
// The fast demo starts only when asked, so the page is still while it is looked at. The first banner turns over once a minute.
const started = ref(false)
</script>

<template>
  <div class="min-h-80 max-w-xl space-y-4 p-6 pt-20">
    <i-banner label="News" :messages="messages" :interval="60000" />
    <p class="text-sm/6 text-ink-muted">
      With two or more messages the banner shows one at a time. It waits while the pointer or the focus is on it, and never turns over by itself under reduced motion.
    </p>
    <i-button v-if="!started" @click="started = true">Start the demo</i-button>
    <i-banner v-else variant="popup" label="Demo" :messages="messages" :interval="1200" :dismissible="false" />
  </div>
</template>
