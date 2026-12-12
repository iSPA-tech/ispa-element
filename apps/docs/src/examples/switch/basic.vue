<script setup lang="ts">
import { ref } from 'vue'

const notifications = ref(true)
const weekly = ref(false)
const big = ref(true)
const status = ref<string | null>(null)
const tones = ['success', 'primary', 'info', 'warning', 'danger', 'secondary']
const toneState = ref(Object.fromEntries(tones.map((t) => [t, true])))
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="switch-sizes">
      <h2 id="switch-sizes" class="text-sm font-semibold">Sizes</h2>
      <div class="flex flex-wrap items-center gap-6">
        <i-switch v-model="weekly" size="small" aria-label="Weekly summary (small)" />
        <i-switch v-model="notifications" aria-label="Notifications (default)" />
        <i-switch v-model="big" size="big" aria-label="Maintenance mode (big)" />
      </div>
      <p class="text-sm text-ink-muted" data-testid="state">
        Small: {{ weekly ? 'on' : 'off' }}. Default: {{ notifications ? 'on' : 'off' }}. Big: {{ big ? 'on' : 'off' }}.
      </p>
    </section>

    <section class="space-y-3" aria-labelledby="switch-icons">
      <h2 id="switch-icons" class="text-sm font-semibold">With an icon on the knob</h2>
      <div class="flex flex-wrap items-center gap-6">
        <i-switch v-model="weekly" show-icon aria-label="Weekly summary, with icon" />
        <i-switch v-model="notifications" show-icon size="big" aria-label="Notifications, with icon" />
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="switch-tones">
      <h2 id="switch-tones" class="text-sm font-semibold">Tones when on</h2>
      <div class="flex flex-wrap items-center gap-6">
        <i-switch v-for="t in tones" :key="t" v-model="toneState[t]" :color-on="t" :aria-label="`Tone ${t}`" />
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="switch-values">
      <h2 id="switch-values" class="text-sm font-semibold">Custom values and disabled</h2>
      <div class="flex flex-wrap items-center gap-6">
        <i-switch v-model="status" value-on="active" value-off="inactive" aria-label="Account status" />
        <i-switch :model-value="true" disabled aria-label="Locked on" />
        <i-switch :model-value="false" disabled aria-label="Locked off" />
      </div>
      <p class="text-sm text-ink-muted">
        The value started as null and was normalised to: <code>{{ status }}</code>
      </p>
    </section>
  </div>
</template>
