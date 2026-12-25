<!--
  What it does: A small bar that says when the connection is lost and for a moment when it is back.
  How to use it: props placement; slots none; events none.
  Footprint: fluid, height nothing while online; one or two lines of text while shown.
  Needs: none.
  Docs: https://element.ispa.tech/components/network-status
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import { networkNotice, type NetworkNotice } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'INetworkStatus' })

defineProps({
  /** `bottom` or `top`: the edge of the screen the bar sits on. */
  placement: { type: String as PropType<'top' | 'bottom'>, default: 'bottom' },
})

const config = useIspaConfig()
const state = ref<NetworkNotice>('online')
let stop: (() => void) | null = null

// Online at load shows nothing. The state is read after mount, so the server and the first client render agree.
onMounted(() => {
  stop = networkNotice((next) => (state.value = next))
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div class="i-network-status group" role="status" :data-state="state" :data-placement="placement">
    <div
      v-if="state !== 'online'"
      class="fixed inset-x-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-lg bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg inset-ring inset-ring-border-strong transition-[opacity,translate] duration-base ease-standard starting:translate-y-2 starting:opacity-0"
      :class="placement === 'top' ? 'top-4' : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'"
      data-part="bar"
    >
      <span class="size-2 shrink-0 rounded-full bg-success group-data-[state=offline]:bg-warning" data-part="dot" aria-hidden="true" />
      <span data-part="message">{{ state === 'offline' ? config.t('ispa.network-status.offline', 'You are offline. Changes may not be saved.') : config.t('ispa.network-status.online', 'Back online') }}</span>
    </div>
  </div>
</template>
