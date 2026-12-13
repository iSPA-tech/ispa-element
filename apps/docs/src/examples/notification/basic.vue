<script setup lang="ts">
import { h, ref } from 'vue'
import { IButton, notification } from '@ispa-tech/element-vue'

const reloaded = ref(0)

// The same key makes the second call replace the first in place.
function backup() {
  notification.open({ message: 'Backup running', description: 'Copying 214 files.', key: 'backup', duration: 0 })
  window.setTimeout(() => notification.success({ message: 'Backup finished', description: 'Saved 214 files.', key: 'backup' }), 1200)
}

// An action under the description. It closes its own notification by key.
function update() {
  notification.info({
    message: 'A new version is ready',
    description: 'Reload the page to get it.',
    key: 'update',
    duration: 0,
    btn: () =>
      h(
        IButton,
        {
          variant: 'primary',
          onClick: () => {
            reloaded.value += 1
            notification.close('update')
          },
        },
        () => 'Reload',
      ),
  })
}
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="notification-types">
      <h2 id="notification-types" class="text-sm font-semibold">Types</h2>
      <p class="text-sm text-ink-muted">A notification leaves after 4.5 seconds unless a duration is given. Hover or focus it to keep it.</p>
      <div class="flex flex-wrap gap-2">
        <i-button @click="notification.success({ message: 'Order shipped', description: 'The customer gets an email with the tracking number.' })">Success</i-button>
        <i-button @click="notification.info({ message: 'Maintenance on Sunday', description: 'The admin is read-only from 02:00 to 03:00.' })">Info</i-button>
        <i-button @click="notification.warning({ message: 'Storage is almost full', description: 'You have used 9.4 of 10 GB.', duration: 8 })">Warning (8s)</i-button>
        <i-button variant="danger" @click="notification.error({ message: 'Payment failed', description: 'The card was declined. Update the card to keep the site online.', duration: 0 })">
          Error (stays)
        </i-button>
        <i-button @click="notification.open({ message: 'Plain, without an icon', duration: 0 })">Plain</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="notification-flow">
      <h2 id="notification-flow" class="text-sm font-semibold">Replace by key, action, placement</h2>
      <div class="flex flex-wrap gap-2">
        <i-button variant="primary" @click="backup">Run a backup</i-button>
        <i-button @click="update">Offer an update</i-button>
        <i-button @click="notification.info({ message: 'Bottom left', description: 'Each corner has its own stack.', placement: 'bottomLeft', duration: 0 })">Bottom left</i-button>
        <i-button variant="ghost" @click="notification.destroy()">Close all</i-button>
      </div>
      <p class="text-sm text-ink-muted" data-testid="reloaded">Reload pressed: {{ reloaded }}</p>
    </section>
  </div>
</template>
