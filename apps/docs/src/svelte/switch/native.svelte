<script lang="ts">
  import { ISwitch } from '@ispa-tech/element-svelte'

  const tones = ['success', 'primary', 'info', 'warning', 'danger', 'secondary']
</script>

<div class="space-y-6 p-6">
  <section class="space-y-3" aria-labelledby="switch-sizes">
    <h2 id="switch-sizes" class="text-sm font-semibold">Sizes</h2>
    <div class="flex flex-wrap items-center gap-6">
      <ISwitch size="small" aria-label="Weekly summary (small)" data-testid="weekly" />
      <ISwitch checked aria-label="Notifications (default)" />
      <ISwitch size="big" checked aria-label="Maintenance mode (big)" />
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="switch-icons">
    <h2 id="switch-icons" class="text-sm font-semibold">With an icon on the knob</h2>
    <div class="flex flex-wrap items-center gap-6">
      <ISwitch showIcon aria-label="Weekly summary, with icon" />
      <ISwitch showIcon size="big" checked aria-label="Notifications, with icon" />
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="switch-tones">
    <h2 id="switch-tones" class="text-sm font-semibold">Tones when on</h2>
    <div class="flex flex-wrap items-center gap-6">
      {#each tones as tone}
        <ISwitch colorOn={tone} checked aria-label={`Tone ${tone}`} />
      {/each}
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="switch-values">
    <h2 id="switch-values" class="text-sm font-semibold">Disabled</h2>
    <div class="flex flex-wrap items-center gap-6">
      <ISwitch checked disabled aria-label="Locked on" />
      <ISwitch disabled aria-label="Locked off" />
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="switch-text">
    <h2 id="switch-text" class="text-sm font-semibold">With text</h2>
    <div class="flex max-w-xl flex-col items-start gap-3">
      <ISwitch size="small" colorOff="secondary" showIcon checked textOn="Repeat this event" />
    </div>
    <div class="max-w-xl">
      <ISwitch title="Two-step sign-in" desc="Ask for a code from your phone after the password." float="right" colorOn="primary" checked />
    </div>
  </section>
</div>
