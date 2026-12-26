<!--
  What it does: A small bar that says when the connection is lost and for a moment when it is back.
  How to use it: props placement; slots none; events none.
  Footprint: fluid, height nothing while online; one or two lines of text while shown.
  Needs: none.
  Docs: https://element.ispa.tech/components/network-status
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { networkNotice, watchEdgeOffset, type NetworkNotice } from '@ispa-tech/element-core'
import { useTopDialog } from '../composables/message-host'
import { useIspaConfig } from '../config'

// The root is a `<Teleport>`, so the attributes go to the host by hand.
defineOptions({ name: 'INetworkStatus', inheritAttrs: false })

const props = defineProps({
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

// While a modal dialog is open the notice lives inside it: the page behind the dialog is covered and inert.
let host: HTMLElement | null = null
const setHost = (el: unknown) => {
  host = el as HTMLElement | null
}
const dialog = useTopDialog(() => host, () => {})

// The float buttons stack above a bar at the bottom.
const bar = ref<HTMLElement | null>(null)
let stopOffset: (() => void) | null = null
watch(
  [bar, () => props.placement],
  ([el, placement]) => {
    stopOffset?.()
    stopOffset = el && placement === 'bottom' ? watchEdgeOffset(el, '--ispa-network-offset', 12) : null
  },
  { flush: 'post' },
)
onBeforeUnmount(() => stopOffset?.())
</script>

<template>
  <Teleport :to="dialog ?? 'body'" :disabled="!dialog">
    <div
      :ref="setHost"
      class="i-network-status group pointer-events-none m-0 overflow-visible border-0 bg-transparent p-0"
      role="status"
      :data-state="state"
      :data-placement="placement"
      v-bind="$attrs"
    >
      <div
        v-if="state !== 'online'"
        ref="bar"
        class="pointer-events-auto fixed inset-x-4 z-(--z-status) mx-auto flex max-w-md items-center gap-3 rounded-lg bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg inset-ring inset-ring-border-strong transition-[opacity,translate] duration-base ease-standard starting:translate-y-2 starting:opacity-0"
        :class="placement === 'top' ? 'top-[calc(1rem+var(--ispa-banner-top,0px))]' : 'bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px))]'"
        data-part="bar"
      >
        <span class="size-2 shrink-0 rounded-full bg-success-mark group-data-[state=offline]:bg-warning-mark" data-part="dot" aria-hidden="true" />
        <span data-part="message">{{ state === 'offline' ? config.t('ispa.network-status.offline', 'You are offline. Changes may not be saved.') : config.t('ispa.network-status.online', 'Back online') }}</span>
      </div>
    </div>
  </Teleport>
</template>
