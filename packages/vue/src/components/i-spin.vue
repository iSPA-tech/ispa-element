<!--
  What it does: Loading ring, alone or over a block of content that is being loaded.
  How to use it: props spinning, tip, size, indicator; slots default, indicator; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/spin
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch, type FunctionalComponent, type PropType, type VNode } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ISpin' })

const props = defineProps({
  spinning: { type: Boolean, default: true },
  /** Text under the ring. */
  tip: { type: String, default: '' },
  size: { type: String, default: 'default' },
  /** A VNode that replaces the ring. The `indicator` slot does the same. */
  indicator: { type: Object as PropType<VNode>, default: undefined },
})

const config = useIspaConfig()

// Literal class names so the Tailwind scanner finds them.
const SIZES: Record<string, string> = { small: 'size-4', default: 'size-5', large: 'size-8' }
const ringSize = computed(() => SIZES[props.size] ?? SIZES.default)

// Around content, the content stays in place, dimmed and out of reach (inert), with the ring over its centre.
// `inert` is bound as true-or-absent: Vue would write inert="false" for false, and the attribute's presence alone
// makes the content inert.
const content = ref<HTMLElement | null>(null)
// Inert content loses the focus: remember what had it and give it back, unless the person has moved on.
let hadFocus: HTMLElement | null = null
watch(
  () => props.spinning,
  async (on) => {
    const active = document.activeElement
    if (on) {
      hadFocus = active instanceof HTMLElement && content.value?.contains(active) ? active : null
      return
    }
    const back = hadFocus
    hadFocus = null
    await nextTick()
    if (back?.isConnected && (!document.activeElement || document.activeElement === document.body)) back.focus({ preventScroll: true })
  },
)

const Custom: FunctionalComponent<{ node: VNode }> = (p) => p.node
Custom.props = ['node']
</script>

<template>
  <div v-if="$slots.default" class="i-spin relative">
    <div
      ref="content"
      :class="spinning ? 'opacity-50 transition-opacity duration-base select-none motion-reduce:transition-none' : null"
      :inert="spinning ? true : undefined"
      :aria-busy="spinning ? 'true' : undefined"
      data-part="content"
    >
      <slot />
    </div>
    <div v-if="spinning" class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary" role="status" data-part="overlay">
      <slot name="indicator">
        <Custom v-if="indicator" :node="indicator" />
        <!-- motion-reduce: an endless turn never settles under the tokens clamp; the ring stands still there. -->
        <span v-else class="animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" :class="ringSize" aria-hidden="true" data-part="indicator" />
      </slot>
      <span v-if="tip" class="text-sm text-ink-muted" data-part="tip">{{ tip }}</span>
      <span v-else class="sr-only">{{ config.t('ispa.spin.loading', 'Loading') }}</span>
    </div>
  </div>
  <span v-else-if="spinning" class="i-spin inline-flex flex-col items-center gap-2 align-middle text-primary" role="status">
    <slot name="indicator">
      <Custom v-if="indicator" :node="indicator" />
      <span v-else class="animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" :class="ringSize" aria-hidden="true" data-part="indicator" />
    </slot>
    <span v-if="tip" class="text-sm text-ink-muted" data-part="tip">{{ tip }}</span>
    <span v-else class="sr-only">{{ config.t('ispa.spin.loading', 'Loading') }}</span>
  </span>
</template>
